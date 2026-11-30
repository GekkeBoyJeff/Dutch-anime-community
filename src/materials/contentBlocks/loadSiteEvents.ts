// What: loads the published events from Evenementen, each in every shape the site shows it: its own page at
// /events/<slug>, a card, a day on the agenda, the next meetup on Home and, for a weekly evening, its tab among the
// evenings of every week.
// Why: the event pages and the blocks that show events (EventTimeline, EventDetail, EventHighlights, EventGrid,
// WeeklyEventTabs) read one list, shaped in one place. Who goes and the places left change with every signup, so they
// are not here: the agenda's loader adds them as they are at the build (loadEventTimeline, loadWhoGoes), and the
// browser brings them up to date (useWhoGoes).
// Use: const events = await loadSiteEvents(supabase); (the build's client, or the signed-in client in the preview)

import type { SupabaseClient } from '@supabase/supabase-js';
import { cache } from 'react';

import type { ListItemProps } from '@/materials/basics/ListItem/ListItem';
import type { MediaProps } from '@/materials/basics/Media/Media';
import type { PhotoPlaceholderName } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder';
import type { EventFacts, EventHost, EventDetailProps, EventTicket } from '@/materials/contentBlocks/EventDetail/EventDetail';
import type { EventHighlightsItem, EventHighlightsFeatured } from '@/materials/contentBlocks/EventHighlights/EventHighlights';
import type { EventTimelineItem } from '@/materials/contentBlocks/EventTimeline/EventTimeline';
import type { WeeklyEvening } from '@/materials/contentBlocks/WeeklyEventTabs/WeeklyEventTabs';
import type { Database } from '@/types/database.types';

// The columns the build may read (the grant for anon leaves out who made it), so a Pick of the generated row.
type EventRow = Pick<
	Database['public']['Tables']['events']['Row'],
	'id' | 'slug' | 'kind' | 'photo_path' | 'name' | 'short_description' | 'description' | 'starts_at' | 'ends_at'
	| 'place' | 'is_weekly' | 'signup_limit' | 'contribution' | 'bring_along' | 'age_note'
>;

type ProgrammeRow = Pick<Database['public']['Tables']['programme_items']['Row'], 'event_id' | 'starts_at' | 'title' | 'note'>;

type HostRow = Database['public']['Functions']['event_hosts']['Returns'][number];

type EventKind = Database['public']['Enums']['event_kind'];

// One published event, in every shape the site shows it.
export type SiteEvent = {
	// The number the dashboard knows it by, for signing up there.
	id: number;
	// The last part of the address: /events/<slug>.
	slug: string;
	// Online, meetup or con.
	kind: EventKind;
	// When it starts; for a weekly event the next time.
	startsAt: Date;
	// One sentence for search engines and link previews.
	description?: string;
	// Whether it is still to come, and not an evening that comes back every week (those stand in Elke week).
	isComing: boolean;
	// Its page, without what the sign-up button does: the page adds that.
	page: EventDetailProps;
	// As a card: under "Ook in de agenda" and in the agenda of Home.
	card: EventHighlightsItem;
	// As a day on the line of the agenda.
	agendaItem: EventTimelineItem;
	// As the next meetup, large on Home.
	featured: EventHighlightsFeatured;
	// For a weekly event: its evening in Elke week.
	evening?: WeeklyEvening;
	// For a weekly event: its row under "Elke week" on Home.
	weeklyRow?: ListItemProps;
};

// When an event happens, worked out once and used by every shape.
type EventTimes = {
	startsAt: Date;
	endsAt?: Date;
	// Whether it ends on another day than it starts, as a con does.
	isMoreDays: boolean;
	// The time it starts and ends, "20:00", from the first time it happened. A weekly event keeps its time of day across
	// summer and winter time; adding weeks to the moment itself would move it an hour.
	startTime: string;
	endTime?: string;
};

// Every date and time on the site is Dutch time, also when the build runs on a server elsewhere.
const TIME_ZONE = 'Europe/Amsterdam';

const DAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { timeZone: TIME_ZONE, day: 'numeric' });
const MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', { timeZone: TIME_ZONE, month: 'long' });
const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat('nl-NL', { timeZone: TIME_ZONE, month: 'short' });
const YEAR_FORMAT = new Intl.DateTimeFormat('nl-NL', { timeZone: TIME_ZONE, year: 'numeric' });
const WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { timeZone: TIME_ZONE, weekday: 'long' });
const SHORT_WEEKDAY_FORMAT = new Intl.DateTimeFormat('nl-NL', { timeZone: TIME_ZONE, weekday: 'short' });
// The whole date, to tell whether two moments fall on the same day.
const DATE_FORMAT = new Intl.DateTimeFormat('nl-NL', { timeZone: TIME_ZONE, dateStyle: 'short' });
const TIME_FORMAT = new Intl.DateTimeFormat('nl-NL', {
	timeZone: TIME_ZONE,
	hour: '2-digit',
	minute: '2-digit',
});

// Elke week counts the days from Monday (1) to Sunday (7).
const WEEKDAYS = ['maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag'];

const KIND_LABELS: Record<EventKind, string> = {
	online: 'Online',
	meetup: 'Meetup',
	con: 'Con',
};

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

// An online evening has no sign-up: its button opens the DAC server on Discord.
const DISCORD_URL = 'https://discord.gg/dutchanimecommunity';

// A con is run by the stand team, shown with the DAC logo instead of one person.
const STAND_TEAM = 'Het standteam';
const DAC_LOGO = '/media/dac-logo.svg';

const DAY_IN_MS = 24 * 60 * 60 * 1000;

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

// "dec." becomes "dec", as the DateTile writes it.
const formatShortMonth = (date: Date): string => SHORT_MONTH_FORMAT.format(date).replace('.', '');

// "Za", as the agenda writes a day.
const formatShortWeekday = (date: Date): string => capitalize(SHORT_WEEKDAY_FORMAT.format(date));

// Two days are joined with "en", three or more with "t/m": "Za en zo", "Vr t/m zo".
const getDayJoiner = (times: EventTimes): string => {
	const isLong = times.endsAt !== undefined && times.endsAt.getTime() - times.startsAt.getTime() > 2 * DAY_IN_MS;

	return isLong ? 't/m' : 'en';
};

// "Zaterdag 21 en zondag 22 november", or "Zaterdag 31 januari en zondag 1 februari" across two months.
const formatDateRange = (startsAt: Date, endsAt: Date, joiner: string): string => {
	const firstDay = `${capitalize(WEEKDAY_FORMAT.format(startsAt))} ${DAY_FORMAT.format(startsAt)}`;
	const lastDay = `${WEEKDAY_FORMAT.format(endsAt)} ${DAY_FORMAT.format(endsAt)} ${MONTH_FORMAT.format(endsAt)}`;

	if (MONTH_FORMAT.format(startsAt) === MONTH_FORMAT.format(endsAt)) {
		return `${firstDay} ${joiner} ${lastDay}`;
	}

	return `${firstDay} ${MONTH_FORMAT.format(startsAt)} ${joiner} ${lastDay}`;
};

// The date and the time on the event's page: "Zaterdag 17 januari" and "13:00 tot 18:00", "Elke vrijdag" for a weekly
// event, and the days with "Hele dag" for a con over more days.
const buildDateLabels = (event: EventRow, times: EventTimes) => {
	const { startsAt, endsAt, startTime, endTime } = times;

	if (times.isMoreDays && endsAt) {
		return {
			dateLabel: formatDateRange(startsAt, endsAt, getDayJoiner(times)),
			timeLabel: 'Hele dag',
		};
	}

	return {
		dateLabel: event.is_weekly
			? `Elke ${WEEKDAY_FORMAT.format(startsAt)}`
			: capitalize(`${WEEKDAY_FORMAT.format(startsAt)} ${DAY_FORMAT.format(startsAt)} ${MONTH_FORMAT.format(startsAt)}`),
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
const buildEventPhoto = (event: EventRow, supabase: SupabaseClient<Database>): EventPhoto => {
	if (!event.photo_path) {
		return { placeholder: SITE_PLACEHOLDERS[event.id % SITE_PLACEHOLDERS.length] };
	}

	return {
		media: {
			src: supabase.storage.from('event-photos').getPublicUrl(event.photo_path).data.publicUrl,
			alt: '',
		},
	};
};

// What it takes to go, per kind, as the event form sets it: an online evening is free and has no sign-up, a con needs
// your own con ticket when it costs something, a meetup has "Ik ga". The places left change live, so the page shows
// the number of places the host set.
const buildEventTicket = (event: EventRow, startTime: string): EventTicket => {
	if (event.kind === 'online') {
		return {
			title: 'Gratis, zonder aanmelden',
			note: `Om ${startTime} in ${event.place ?? 'Discord'}. Schuif gewoon aan.`,
			action: {
				value: 'Naar Discord',
				url: DISCORD_URL,
			},
		};
	}

	if (event.kind === 'con') {
		return {
			title: event.contribution ? 'Eigen conticket nodig' : 'Gratis',
			note: event.contribution ? `Het ticket koop je bij ${event.name} zelf. Langskomen bij de stand is gratis.` : undefined,
			action: { value: 'Ik ga ook' },
		};
	}

	return {
		title: event.signup_limit ? `${event.signup_limit} plekken` : 'Iedereen is welkom',
		note: 'Je meldt je aan met je Discord-account',
		action: { value: 'Ik ga' },
	};
};

// Who organises it: the stand team for a con, otherwise the member who made the event, when their account still exists.
const buildEventHost = (event: EventRow, host: HostRow | undefined): EventHost | undefined => {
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
const buildEventFacts = (event: EventRow, programme: ProgrammeRow[]) => {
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
			// The time of day comes as "14:00:00".
			label: item.starts_at.slice(0, 5),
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
const buildEventPage = (event: EventRow, programme: ProgrammeRow[], host: HostRow | undefined, times: EventTimes, photo: EventPhoto): EventDetailProps => {
	const { startsAt } = times;
	const { dateLabel, timeLabel } = buildDateLabels(event, times);
	const about = event.description ?? event.short_description;

	return {
		breadcrumb: [
			{
				value: 'Agenda',
				url: '/agenda',
			},
			{ value: event.name },
		],
		media: photo.media,
		placeholder: photo.placeholder,
		kind: KIND_LABELS[event.kind],
		price: event.contribution ?? 'Gratis',
		title: event.name,
		day: DAY_FORMAT.format(startsAt),
		month: formatShortMonth(startsAt),
		dateLabel,
		timeLabel,
		placeLabel: event.place ?? '',
		placeNote: event.kind === 'meetup' ? 'Het adres zie je als je je hebt aangemeld' : undefined,
		ticket: buildEventTicket(event, times.startTime),
		host: buildEventHost(event, host),
		about: about
			? {
				title: 'Wat we doen',
				text: about,
			}
			: undefined,
		...buildEventFacts(event, programme),
		phoneBar: {
			title: event.name,
			line: event.is_weekly ? dateLabel : `${formatShortWeekday(startsAt)} ${DAY_FORMAT.format(startsAt)} ${formatShortMonth(startsAt)}`,
		},
	};
};

// The event as a card, a day on the agenda and the next meetup on Home: the same facts, each in the words of its block.
const buildListShapes = (event: EventRow, page: EventDetailProps, host: HostRow | undefined, times: EventTimes) => {
	const { startsAt, endsAt, isMoreDays, startTime } = times;
	const url = `/events/${event.slug}`;
	const cost = event.contribution ?? 'Gratis';
	const days = endsAt ? `${formatShortWeekday(startsAt)} ${getDayJoiner(times)} ${SHORT_WEEKDAY_FORMAT.format(endsAt)}` : '';

	const card: EventHighlightsItem = {
		kind: event.kind,
		title: event.name,
		dateLabel: `${DAY_FORMAT.format(startsAt)} ${MONTH_FORMAT.format(startsAt)}`,
		weekdayLabel: WEEKDAY_FORMAT.format(startsAt),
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

	const agendaItem: EventTimelineItem = {
		kind: event.kind,
		day: DAY_FORMAT.format(startsAt),
		weekday: isMoreDays && endsAt ? `${formatShortWeekday(startsAt)}–${SHORT_WEEKDAY_FORMAT.format(endsAt)}` : formatShortWeekday(startsAt),
		month: capitalize(MONTH_FORMAT.format(startsAt)),
		year: YEAR_FORMAT.format(startsAt),
		time: isMoreDays ? 'hele dag' : startTime,
		title: event.name,
		place: event.place ?? '',
		cost,
		media: page.media,
		placeholder: page.placeholder,
		url,
	};

	const featured: EventHighlightsFeatured = {
		kind: event.kind,
		title: event.name,
		label: 'Eerstvolgende meetup',
		dateLabel: page.dateLabel,
		text: event.short_description ?? undefined,
		timeLabel: page.timeLabel?.replace(' tot ', ' – '),
		placeLabel: event.place ?? undefined,
		media: page.media,
		placeholder: page.placeholder,
		signUpUrl: url,
		url,
	};

	return {
		card,
		agendaItem,
		featured,
	};
};

// A weekly event in Elke week and under "Elke week" on Home: the weekday and the time of its next evening.
const buildWeeklyShapes = (event: EventRow, times: EventTimes) => {
	const weekday = WEEKDAY_FORMAT.format(times.startsAt);

	const evening: WeeklyEvening = {
		weekday: WEEKDAYS.indexOf(weekday) + 1,
		time: times.startTime,
		title: event.name,
		place: event.place ?? '',
		text: event.short_description ?? undefined,
	};

	const weeklyRow: ListItemProps = {
		title: event.name,
		sub: `Elke ${weekday} · ${times.startTime} · ${event.place ?? 'Discord'}`,
		icon: event.kind === 'online' ? 'tv' : 'users',
		trailingIcon: 'arrow-right',
		url: `/events/${event.slug}`,
	};

	return {
		evening,
		weeklyRow,
	};
};

// One event in every shape. A weekly event is shown at its next time: a week further each time, until it is now or
// later, as the dashboard does.
const toSiteEvent = (event: EventRow, programme: ProgrammeRow[], host: HostRow | undefined, photo: EventPhoto, now: Date): SiteEvent => {
	const startsAt = new Date(event.starts_at);
	const endsAt = event.ends_at ? new Date(event.ends_at) : undefined;

	while (event.is_weekly && startsAt < now) {
		startsAt.setTime(startsAt.getTime() + 7 * DAY_IN_MS);
		endsAt?.setTime(endsAt.getTime() + 7 * DAY_IN_MS);
	}

	const times: EventTimes = {
		startsAt,
		endsAt,
		isMoreDays: endsAt !== undefined && DATE_FORMAT.format(startsAt) !== DATE_FORMAT.format(endsAt),
		startTime: TIME_FORMAT.format(new Date(event.starts_at)),
		endTime: event.ends_at ? TIME_FORMAT.format(new Date(event.ends_at)) : undefined,
	};
	const page = buildEventPage(event, programme, host, times, photo);

	return {
		id: event.id,
		slug: event.slug,
		kind: event.kind,
		startsAt,
		description: event.short_description ?? undefined,
		isComing: !event.is_weekly && (endsAt ?? startsAt) >= now,
		page,
		...buildListShapes(event, page, host, times),
		...(event.is_weekly ? buildWeeklyShapes(event, times) : {}),
	};
};

// Every published event, in the order they happen next. event_hosts() gives who made each one, because the build
// (anon) may not read the members table. cache() (from React) keeps the result for one render, so generateMetadata and
// the page share a single load.
export const loadSiteEvents = cache(async (supabase: SupabaseClient<Database>): Promise<SiteEvent[]> => {
	const [eventsResult, programmeResult, hostsResult] = await Promise.all([
		supabase
			.from('events')
			.select('id, slug, kind, photo_path, name, short_description, description, starts_at, ends_at, place, is_weekly, signup_limit, contribution, bring_along, age_note')
			// RLS gives the build (anon) only published events. The preview runs signed in, as someone who may also see
			// concepts, so the site's rule is written out here as well.
			.eq('status', 'published'),
		supabase.from('programme_items').select('event_id, starts_at, title, note').order('starts_at'),
		supabase.rpc('event_hosts'),
	]);

	if (eventsResult.error) {
		throw eventsResult.error;
	}

	if (programmeResult.error) {
		throw programmeResult.error;
	}

	if (hostsResult.error) {
		throw hostsResult.error;
	}

	const now = new Date();
	const events: SiteEvent[] = [];

	for (const event of eventsResult.data) {
		const programme = programmeResult.data.filter((item) => item.event_id === event.id);
		const host = hostsResult.data.find((row) => row.event_id === event.id);

		events.push(toSiteEvent(event, programme, host, buildEventPhoto(event, supabase), now));
	}

	return events.toSorted((first, second) => first.startsAt.getTime() - second.startsAt.getTime());
});
