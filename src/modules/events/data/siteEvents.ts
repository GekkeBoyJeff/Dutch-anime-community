// What: loads the published events from Evenementen, each in every shape the site shows it: its own page at
// /events/<slug>, a card, a day on the agenda, a card under "Geweest" once it took place, the card beside a menu and,
// for a weekly evening, its tab among the evenings of every week.
// Why: the event pages and the blocks that show events (EventTimeline, EventDetail, EventListBlock, EventGrid,
// WeeklyEventTabs) read one list, shaped in one place. Who goes and the places left change with every signup, so the
// lists here do not hold them: the agenda's loader adds the places left as they are at the build (loadEventTimeline),
// the page of an event that took place reads who went (loadPublishedWhoGoes), and the browser brings them up to date
// (useWhoGoes).
// Use: const events = await loadSiteEvents(supabase); (the build's client, or the signed-in client in the preview)

import type { SupabaseClient } from '@supabase/supabase-js';
import { cache } from 'react';

import { getBuildSupabase } from '@/data/supabase';
import { buildEvent } from '@/lib/buildStructuredData';
import type { StructuredDataNode } from '@/lib/buildStructuredData';
import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { formatDate, formatDateTitle, getDutchDay, getLastDay } from '@/lib/formatDates';
import { buildEventPageUrl, buildEventSitePath } from '@/lib/urls/buildEventUrls';
import type { MediaProps } from '@/materials/basics/Media/Media';
import type { MenuFeaturedProps } from '@/materials/components/MenuFeatured/MenuFeatured';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { EventFacts, EventHost, EventDetailProps } from '@/materials/contentBlocks/EventDetail/EventDetail';
import type { PhotoCardGridItem } from '@/materials/contentBlocks/PhotoCardGrid/PhotoCardGrid';
import type { WeeklyEvening } from '@/materials/contentBlocks/WeeklyEventTabs/WeeklyEventTabs';
import type { EventCardProps } from '@/modules/events/components/EventCard/EventCard';
import type { EventRowsItem } from '@/modules/events/components/EventRows/EventRows';
import { getEventPhotoUrl } from '@/modules/events/data/eventPhotos';
import { loadWhoGoes } from '@/modules/events/data/whoGoes';
import type { CalendarEvent, CalendarProgrammeItem } from '@/modules/events/lib/buildCalendarFile';
import { buildEventSignUp } from '@/modules/events/lib/buildEventSignUp';
import type { EventSignUpFacts } from '@/modules/events/lib/buildEventSignUp';
import { formatContribution } from '@/modules/events/lib/describeEvent';
import { EVENT_KIND_LABELS } from '@/modules/events/lib/eventKinds';
import { formatProgrammeTime, orderProgramme } from '@/modules/events/lib/orderProgramme';
import type { Database, Enums, Tables } from '@/types/database.types';

// The columns the build may read (the grant for anon leaves out who made it), so a Pick of the generated row.
type SiteEventRow = Pick<
	Tables<'events'>,
	'id' | 'slug' | 'kind' | 'photo_path' | 'name' | 'short_description' | 'description' | 'ends_at'
	| 'place' | 'is_weekly' | 'signup_limit' | 'contribution' | 'contribution_cents' | 'bring_along' | 'age_note'
> & {
	// A published event always has a date; only a draft can be without.
	starts_at: string;
	// A con's own ticket: whether it needs one and where it is bought. Only a con has these settings.
	con_editions: Pick<Tables<'con_editions'>, 'needs_con_ticket' | 'ticket_url'> | null;
};

type ProgrammeRow = Pick<Tables<'programme_items'>, 'event_id' | 'day' | 'starts_at' | 'title' | 'note'>;

type HostRow = Database['public']['Functions']['event_hosts']['Returns'][number];

// One published event, in every shape the site shows it.
export type SiteEvent = {
	// The number the dashboard knows it by, for signing up there.
	id: number;
	// The last part of the address: /events/<slug>.
	slug: string;
	// Online, meetup or con.
	kind: Enums<'event_kind'>;
	// When it starts; for a weekly event the next time.
	startsAt: Date;
	// One sentence for search engines and link previews.
	description?: string;
	// Whether it is still to come, and not an evening that comes back every week (those stand in Elke week).
	isComing: boolean;
	// Whether it took place: not to come, and not an evening that comes back every week.
	isPast: boolean;
	// Its page, without what the sign-up button does: the page adds that.
	page: EventDetailProps;
	// What its sign-up is made from, so the browser can say it again with who goes now.
	signUp: EventSignUpFacts;
	// What "In je agenda" on its page puts in a calendar: the event and its programme.
	calendar: CalendarEvent;
	calendarProgramme: CalendarProgrammeItem[];
	// As a card: under "Ook in de agenda".
	card: EventCardProps;
	// As a day on the line of the agenda, and in the agenda of Home.
	agendaItem: EventRowsItem;
	// As a card under "Geweest" once it took place: its name, the day and the place, its photo, and its own page.
	pastCard: PhotoCardGridItem;
	// As the card beside a menu that shows the next event: the day and the time, its name, a sentence, and its page.
	menuCard: MenuFeaturedProps;
	// For a weekly event: its evening in Elke week.
	evening?: WeeklyEvening;
	// What it is for search engines, on its page (structured data).
	structuredData: StructuredDataNode;
};

// When an event happens, worked out once and used by every shape.
type EventTimes = {
	startsAt: Date;
	endsAt?: Date;
	// A moment on its last day: an event that ends in the night ends on the day before (getLastDay).
	lastDay?: Date;
	// Whether it ends on another day than it starts, as a con does.
	isMoreDays: boolean;
	// The time it starts and ends, "20:00", from the first time it happened. A weekly event keeps its time of day across
	// summer and winter time; adding weeks to the moment itself would move it an hour.
	startTime: string;
	endTime?: string;
};

// Elke week counts the days from Monday (1) to Sunday (7).
const WEEKDAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];

// What the host's rank is called after their name: "Name Surname · eventmanager".
const HOST_ROLES: Record<HostRow['rank'], string> = {
	member: 'lid',
	stand_staff: 'standcrew',
	event_manager: 'eventmanager',
	trial_yakuza: 'trial yakuza',
	yakuza: 'yakuza',
	head_yakuza: 'hoofd yakuza',
	oyabun: 'oyabun',
};


// A con is run by the stand team, shown with the DAC logo instead of one person.
const STAND_TEAM = 'Het standteam';
const DAC_LOGO = '/media/dac-logo.svg';

// "dec." becomes "dec", as the DateTile writes it.
const formatShortMonth = (date: Date): string => formatDate(date, 'shortMonth');

// "Za", as the agenda writes a day.
const formatShortWeekday = (date: Date): string => formatDateTitle(date, 'shortWeekday');

// Two days are joined with "en", three or more with "t/m": "Za en zo", "Vr t/m zo".
const getDayJoiner = (times: EventTimes): string => {
	const isLong = times.endsAt !== undefined && times.endsAt.getTime() - times.startsAt.getTime() > 2 * MILLISECONDS_PER_DAY;

	return isLong ? 't/m' : 'en';
};

// "Zaterdag 21 en zondag 22 november", or "Zaterdag 31 januari en zondag 1 februari" across two months.
const formatDateRange = (startsAt: Date, lastDate: Date, joiner: string): string => {
	const firstDay = `${formatDateTitle(startsAt, 'weekday')} ${formatDate(startsAt, 'dayNumber')}`;
	const lastDay = `${formatDate(lastDate, 'weekday')} ${formatDate(lastDate, 'dayNumber')} ${formatDate(lastDate, 'month')}`;

	if (formatDate(startsAt, 'month') === formatDate(lastDate, 'month')) {
		return `${firstDay} ${joiner} ${lastDay}`;
	}

	return `${firstDay} ${formatDate(startsAt, 'month')} ${joiner} ${lastDay}`;
};

// The day in short, on the menu card: "Za 9 jan", or "Elke maandag" for a weekly event.
const formatShortDate = (event: SiteEventRow, times: EventTimes): string => {
	if (event.is_weekly) {
		return `Elke ${formatDate(times.startsAt, 'weekday')}`;
	}

	return `${formatShortWeekday(times.startsAt)} ${formatDate(times.startsAt, 'dayNumber')} ${formatShortMonth(times.startsAt)}`;
};

// The date and the time on the event's page: "Zaterdag 17 januari" and "13:00 tot 18:00", "Elke vrijdag" for a weekly
// event, and the days with "Hele dag" for a con over more days.
const buildDateLabels = (event: SiteEventRow, times: EventTimes) => {
	const { startsAt, lastDay, startTime, endTime } = times;

	if (times.isMoreDays && lastDay) {
		return {
			dateLabel: formatDateRange(startsAt, lastDay, getDayJoiner(times)),
			timeLabel: 'Hele dag',
		};
	}

	return {
		dateLabel: event.is_weekly
			? `Elke ${formatDate(startsAt, 'weekday')}`
			: formatDateTitle(startsAt, 'weekdayDay'),
		timeLabel: endTime ? `${startTime} tot ${endTime}` : startTime,
	};
};

// The soft colours an event without a photo gets on the site, each with its own Amelia.
const SITE_PLACEHOLDERS: PhotoPlaceholderName[] = ['dusk', 'clay', 'butter', 'sage'];

// The photo of an event, or the placeholder that shows where it has none.
type EventPhoto = {
	media?: MediaProps;
	placeholder?: PhotoPlaceholderName;
};

// The photo from Storage (the bucket is public, so its address works for everyone), or, without one, Amelia on a soft
// colour. The event's number picks the colour, so it keeps the same one on every page and in every build, and events
// side by side in the agenda differ.
const buildEventPhoto = (event: SiteEventRow, supabase: SupabaseClient<Database>): EventPhoto => {
	if (!event.photo_path) {
		return { placeholder: SITE_PLACEHOLDERS[event.id % SITE_PLACEHOLDERS.length] };
	}

	return {
		media: {
			src: getEventPhotoUrl(event.photo_path, supabase),
			alt: '',
		},
	};
};

// Who organises it: the stand team for a con, otherwise the member who made the event, when their account still exists.
const buildEventHost = (event: SiteEventRow, host: HostRow | undefined): EventHost | undefined => {
	if (event.kind === 'con') {
		return {
			label: 'Georganiseerd door',
			name: STAND_TEAM,
			avatarUrl: DAC_LOGO,
		};
	}

	if (!host) {
		return undefined;
	}

	return {
		label: 'Georganiseerd door',
		name: `${host.name} · ${HOST_ROLES[host.rank]}`,
		avatarUrl: host.photo_url ?? undefined,
	};
};

// The programme and what is good to know, each left out when there is nothing in it.
const buildEventFacts = (event: SiteEventRow, programme: ProgrammeRow[], times: EventTimes) => {
	const goodToKnow = [
		{
			label: 'Mee',
			value: event.bring_along ?? '',
		},
		{
			label: 'Leeftijd',
			value: event.age_note ?? '',
		},
	].filter((fact) => fact.value);

	const programmeFacts: EventFacts = {
		title: 'Programma',
		items: programme.map((item) => ({
			label: formatProgrammeTime(item, times.isMoreDays),
			value: item.note ? `${item.title} · ${item.note}` : item.title,
		})),
	};

	return {
		programme: programme.length > 0 ? programmeFacts : undefined,
		goodToKnow: goodToKnow.length > 0
			? {
				title: 'Goed om te weten',
				items: goodToKnow,
			}
			: undefined,
	};
};

// The page of the event: everything that stays the same between two builds.
const buildEventPage = (event: SiteEventRow, programme: ProgrammeRow[], host: HostRow | undefined, times: EventTimes, photo: EventPhoto, signUp: EventSignUpFacts): EventDetailProps => {
	const { dateLabel, timeLabel } = buildDateLabels(event, times);
	const about = event.description ?? event.short_description;

	return {
		media: photo.media,
		placeholder: photo.placeholder,
		kind: EVENT_KIND_LABELS[event.kind],
		price: signUp.price,
		title: event.name,
		dateLabel,
		timeLabel,
		placeLabel: event.place ?? '',
		...buildEventSignUp(signUp),
		host: buildEventHost(event, host),
		about: about
			? {
				title: 'Wat we doen',
				text: about,
			}
			: undefined,
		...buildEventFacts(event, programme, times),
	};
};

// The event as a card, as a day on the agenda, as a card under "Geweest" and as the card beside a menu: the same facts,
// each in the words of its block.
const buildListShapes = (event: SiteEventRow, page: EventDetailProps, host: HostRow | undefined, times: EventTimes) => {
	const { startsAt, lastDay, isMoreDays, startTime } = times;
	const url = buildEventSitePath(event.slug);
	const cost = formatContribution(event.contribution, event.contribution_cents);
	const days = lastDay ? `${formatShortWeekday(startsAt)} ${getDayJoiner(times)} ${formatDate(lastDay, 'shortWeekday')}` : '';

	const card: EventCardProps = {
		title: event.name,
		dateLabel: `${formatDate(startsAt, 'dayNumber')} ${formatDate(startsAt, 'month')}`,
		weekdayLabel: formatDate(startsAt, 'weekday'),
		text: event.short_description ?? undefined,
		timeLabel: isMoreDays ? `${days}, hele dag` : startTime,
		placeLabel: event.place ?? undefined,
		tag: cost,
		media: page.media,
		placeholder: page.placeholder,
		hostLabel: event.kind === 'con' ? STAND_TEAM : host && `${host.name.split(/\s+/)[0]} organiseert`,
		hostAvatarUrl: event.kind === 'con' ? DAC_LOGO : host?.photo_url ?? undefined,
		url,
		calendarUrl: url,
	};

	const agendaItem: EventRowsItem = {
		kind: event.kind,
		day: formatDate(startsAt, 'dayNumber'),
		weekday: isMoreDays && lastDay ? `${formatShortWeekday(startsAt)}–${formatDate(lastDay, 'shortWeekday')}` : formatShortWeekday(startsAt),
		month: formatDateTitle(startsAt, 'month'),
		shortMonth: formatShortMonth(startsAt),
		year: formatDate(startsAt, 'year'),
		time: isMoreDays ? 'hele dag' : startTime,
		title: event.name,
		place: event.place ?? '',
		cost,
		media: page.media,
		placeholder: page.placeholder,
		url,
	};

	const pastCard: PhotoCardGridItem = {
		title: event.name,
		line: [page.dateLabel, event.place].filter(Boolean).join(' · '),
		media: page.media,
		placeholder: page.placeholder,
		url,
	};

	const menuCard: MenuFeaturedProps = {
		caption: `${formatShortDate(event, times)} · ${startTime}`,
		title: event.name,
		text: event.short_description ?? undefined,
		action: {
			value: 'Bekijk het event',
			url,
		},
	};

	return {
		card,
		agendaItem,
		pastCard,
		menuCard,
	};
};

// A weekly event in Elke week: the weekday and the time of its next evening.
const buildWeeklyEvening = (event: SiteEventRow, times: EventTimes): WeeklyEvening => {
	const weekday = formatDate(times.startsAt, 'weekday');

	return {
		weekday: WEEKDAYS.indexOf(weekday) + 1,
		time: times.startTime,
		title: event.name,
		place: event.place ?? '',
		text: event.short_description ?? undefined,
	};
};

// What it costs to come, for search engines, as the page says it: nothing for a free event, the amount the event team
// gave its contribution, and no price for a con (it sells its tickets on its own site) or a contribution without an
// amount.
const getPriceCents = (event: SiteEventRow): number | undefined => {
	if (event.kind === 'con') {
		return undefined;
	}

	if (!event.contribution) {
		return 0;
	}

	return event.contribution_cents ?? undefined;
};

// One event in every shape. A weekly event is shown at its next time: a week further each time, until it is now or
// later, as the dashboard does.
const toSiteEvent = (event: SiteEventRow, programme: ProgrammeRow[], host: HostRow | undefined, photo: EventPhoto, now: Date): SiteEvent => {
	const startsAt = new Date(event.starts_at);
	const endsAt = event.ends_at ? new Date(event.ends_at) : undefined;

	while (event.is_weekly && startsAt < now) {
		startsAt.setTime(startsAt.getTime() + 7 * MILLISECONDS_PER_DAY);
		endsAt?.setTime(endsAt.getTime() + 7 * MILLISECONDS_PER_DAY);
	}

	const lastDay = endsAt ? getLastDay(startsAt, endsAt) : undefined;
	const times: EventTimes = {
		startsAt,
		endsAt,
		lastDay,
		isMoreDays: lastDay !== undefined && getDutchDay(startsAt) !== getDutchDay(lastDay),
		startTime: formatDate(event.starts_at, 'time'),
		endTime: event.ends_at ? formatDate(event.ends_at, 'time') : undefined,
	};
	const signUp: EventSignUpFacts = {
		kind: event.kind,
		name: event.name,
		place: event.place ?? undefined,
		startTime: times.startTime,
		price: formatContribution(event.contribution, event.contribution_cents),
		needsConTicket: event.con_editions?.needs_con_ticket ?? false,
		ticketUrl: event.con_editions?.ticket_url ?? undefined,
		signupLimit: event.signup_limit ?? undefined,
		manageUrl: buildEventPageUrl(event.id),
	};
	const page = buildEventPage(event, programme, host, times, photo, signUp);

	return {
		id: event.id,
		slug: event.slug,
		kind: event.kind,
		startsAt,
		description: event.short_description ?? undefined,
		isComing: !event.is_weekly && (endsAt ?? startsAt) >= now,
		isPast: !event.is_weekly && (endsAt ?? startsAt) < now,
		page,
		signUp,
		// Only the fields the calendar file reads, so the page does not carry the whole event twice.
		calendar: {
			event: {
				id: event.id,
				slug: event.slug,
				name: event.name,
				place: event.place,
				is_weekly: event.is_weekly,
				contribution: event.contribution,
				contribution_cents: event.contribution_cents,
				bring_along: event.bring_along,
			},
			startsAt,
			endsAt,
		},
		calendarProgramme: programme,
		...buildListShapes(event, page, host, times),
		evening: event.is_weekly ? buildWeeklyEvening(event, times) : undefined,
		structuredData: buildEvent({
			path: buildEventSitePath(event.slug),
			name: event.name,
			description: event.short_description ?? undefined,
			startsAt,
			endsAt,
			isOnline: event.kind === 'online',
			place: event.place ?? undefined,
			imageUrl: photo.media?.src,
			priceCents: getPriceCents(event),
			isOrganisedByDac: event.kind !== 'con',
		}),
	};
};

// Every published event, in the order they happen next. event_hosts() gives who made each one, because the build
// (anon) may not read the members table. cache() (from React) keeps the result for one render, so generateMetadata and
// the page share a single load.
export const loadSiteEvents = cache(async (supabase: SupabaseClient<Database>): Promise<SiteEvent[]> => {
	const [eventsResult, programmeResult, hostsResult] = await Promise.all([
		supabase
			.from('events')
			.select('id, slug, kind, photo_path, name, short_description, description, starts_at, ends_at, place, is_weekly, signup_limit, contribution, contribution_cents, bring_along, age_note, con_editions (needs_con_ticket, ticket_url)')
			// RLS gives the build (anon) only published events. The preview runs signed in, as someone who may also see
			// drafts and the parts of a programme for the staff only, so the site's rules are written out here as well.
			.eq('status', 'published')
			.not('starts_at', 'is', null)
			.throwOnError(),
		supabase.from('programme_items').select('event_id, day, starts_at, title, note').eq('is_staff_only', false).throwOnError(),
		supabase.rpc('event_hosts').throwOnError(),
	]);

	const now = new Date();
	const events: SiteEvent[] = [];

	for (const event of eventsResult.data) {
		const programme = orderProgramme(programmeResult.data.filter((item) => item.event_id === event.id));
		const host = hostsResult.data.find((row) => row.event_id === event.id);

		events.push(toSiteEvent(event, programme, host, buildEventPhoto(event, supabase), now));
	}

	return events.toSorted((first, second) => first.startsAt.getTime() - second.startsAt.getTime());
});

// The published events as the build reads them, signed out: what the event pages of the site are made from.
export const loadPublishedEvents = () => loadSiteEvents(getBuildSupabase());

// Who went to these events as the build reads them, for the page of an event that took place.
export const loadPublishedWhoGoes = (slugs: string[]) => loadWhoGoes(getBuildSupabase(), slugs);
