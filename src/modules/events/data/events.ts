// The events as the dashboard shows them: every event the signed-in member may see, with their own place on its list
// and, for a con, how many staff it has and how many blocks are short, as an item of EventList or a card of Start; and
// one event as its page shows it, publishing it and deleting it. Which events come back is decided by RLS on events (a
// draft only for the event team); who is on an event's list is told only to the event team (list_signups(),
// event_people()), and the exact address only to those with a spot and the event team (RLS). The event team publishes
// and deletes; every save about events loads everything under 'events' again. A draft of a con whose days are not
// chosen yet has no date and is not among them (undatedDrafts.ts).

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { removeImage } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import type { Rank } from '@/data/viewer';
import { capitalize } from '@/lib/capitalize';
import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { formatDate, formatDaysUntil, formatDaysWithMonth, formatTimeSpan } from '@/lib/formatDates';
import { buildEditEventUrl, buildEventPageUrl } from '@/lib/urls/buildEventUrls';
import type { ConEditionDay, LoadedConEdition } from '@/modules/events/data/conEdition';
import { conEditionQuery } from '@/modules/events/data/conEdition';
import { EVENT_PHOTO_BUCKET, getEventPhotoUrl } from '@/modules/events/data/eventPhotos';
import { loadProgramme } from '@/modules/events/data/programme';
import { loadWhoGoes } from '@/modules/events/data/whoGoes';
import { isRosterHidden } from '@/modules/events/lib/calculateRoster';
import { formatEventDateLine, formatFull } from '@/modules/events/lib/describeEvent';
import { formatEventPlace, getEventPlaceholder } from '@/modules/events/lib/eventKinds';
import type { Enums, Tables } from '@/types/database.types';
import type { IconName, PhotoPlaceholderName } from '@/types/shapeNames';
import type { AvatarProps, MediaProps, MenuProps, ProgressProps, TagProps } from '@/types/shapes';

type MenuItem = NonNullable<MenuProps['items']>[number];

// What EventCard shows of one event; toEventCard makes it for the dashboard, and buildListShapes in siteEvents.ts
// for the site's lists.
export type EventCardProps = {
	// The look. Leave it out for the standard card: the photo in 16:10 inside the card, with a margin and its own round
	// corners, and how soon it is and the cost as see-through tags on it; 'full-bleed' runs the photo in 16:9 to the
	// card's top and sides, with how soon it is as a round pill in the tag colour of the surface around the card.
	variant?: EventCardVariant;
	// The name of the event.
	title: string;
	// The date, written out, e.g. "21 november".
	dateLabel?: string;
	// The day of the week after the date, e.g. "zaterdag".
	weekdayLabel?: string;
	// What happens, in a sentence or two.
	text?: string;
	// When, e.g. "Za en zo, hele dag" or "19:30".
	timeLabel?: string;
	// Where, e.g. "Jaarbeurs Utrecht" or "Discord, #cinema".
	placeLabel?: string;
	// What it costs, shown as a tag on the photo, e.g. "Gratis" or "Eigen conticket".
	tag?: string;
	// How soon it is, shown as a tag on the photo before the cost, e.g. "Over 10 dagen".
	countdown?: string;
	// Who comes, as a round tag under the time and place: "Aangemeld" (good, with a check), "Wachtlijst · plek 3"
	// (yellow, with a clock) or "23 aangemeld" with an icon.
	status?: TagProps;
	// The photo at the top.
	media?: MediaProps;
	// What shows at the top when there is no photo (see PhotoPlaceholder): Amelia on a soft colour, or a TV for
	// something online. Defaults to the grey frame.
	placeholder?: PhotoPlaceholderName;
	// Who hosts it, e.g. "Het standteam" or "Name Surname organiseert".
	hostLabel?: string;
	// The host's photo beside that line, or the DAC logo for the team.
	hostAvatarUrl?: string;
	// Where the card leads. The whole card becomes the link.
	url?: string;
	// A link that adds the event to your calendar ("In je agenda").
	calendarUrl?: string;
};

// The looks a card can have (see EventCardProps).
type EventCardVariant = 'full-bleed';

// One event as a row of EventList, the list of events of the dashboard ("Overzicht", "Mijn aanmeldingen", "Concepten",
// "Geweest"). toEventListItem makes it from a loaded event, with how it stands for the viewer.
export type EventListItem = {
	// A unique key for the row, such as the event's id.
	id: string;
	// The name of the event.
	title: string;
	// The kind: online (in Discord), a meetup (somewhere in the country) or a con (the DAC stand).
	kind: Enums<'event_kind'>;
	// When it starts, as an ISO date and time. For a weekly event: the next time it happens. Leave it out for a draft
	// whose days are not chosen yet: it stands under "Nog geen datum".
	startsAt?: string;
	// When it ends, as an ISO date and time; on another day for a con. Leave it out when unknown.
	endsAt?: string;
	// Whether it happens every week on this weekday ("Elke donderdag"). Defaults to false.
	isWeekly?: boolean;
	// Where it is, as everyone may see it ("Den Haag", "Discord #bioscoop").
	place?: string;
	// The photo. Without one the row has a cream tile with the icon of its kind.
	photoUrl?: string;
	// How it stands (see EventListStatus).
	status?: EventListStatus;
	// Where the row leads: the event's page.
	url: string;
	// The ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen"), for those who may change events; not on a phone. Defaults
	// to none: the row then ends with an arrow.
	actions?: MenuItem[];
};

// How an event stands, in two short lines; on a phone one line joined by a dot ("Vol · 3 op de wachtlijst").
export type EventListStatus = {
	// The first line: "23 aangemeld", "Je bent aangemeld".
	value: string;
	// The line under it: "Geen limiet", "Nog 6 plekken". Defaults to none: a weekly event then says "Elke donderdag"
	// there, from a tablet up.
	detail?: string;
	// How it reads (see EventListTone). Defaults to 'default'.
	tone?: EventListTone;
	// An icon, so a colour never stands alone: before the second line, or without one before the first; not on a phone.
	icon?: IconName;
	// How full the event is, as a thin bar beside the first line ("14 van 20"); not on a phone.
	progress?: ProgressProps;
};

// How a status reads: plain, good news (green, "Je bent aangemeld"), something to watch (warm yellow, "Vol"), or not
// there yet (muted, "Concept").
type EventListTone = 'default' | 'good' | 'warning' | 'muted';

// A shift of the viewer at a con: a stretch of the roster's blocks in a row that they stand in, with its day.
// findNextOwnShift (calculateRoster.js) finds it for "Je volgende shift" and "Jouw shift" on Start.
export type OwnShift = {
	day: ConEditionDay;
	startsAt: Date;
	endsAt: Date;
};

// An event with its date, which only a draft can be without (undatedDrafts.ts).
export type EventRow = Tables<'events'> & { starts_at: string };

// One event as the pages use it.
export type LoadedEvent = {
	event: EventRow;
	// The public address of the photo in Storage, when there is one.
	photoUrl?: string;
	// When it starts and ends. A weekly event moves on to its next week once a week has passed.
	startsAt: Date;
	endsAt?: Date;
	// Whether it is over ("Afgelopen"). A weekly event never is.
	isPast: boolean;
	// How many have a spot, and how many wait.
	signedUp: number;
	waiting: number;
	// How many spots are held for someone on the waiting list who has 24 hours to take it.
	offered: number;
	// Whether every spot is taken or held for an offer, so a new signup goes on the waiting list. Never for an event
	// without a limit.
	isFull: boolean;
	// The viewer's own place: a spot, an offer of one, or the waiting list with their number on it.
	ownStatus?: Enums<'signup_status'>;
	ownPlace?: number;
	// Until when the viewer can take the spot they were offered ("Er is een plek voor je · nog 23 uur").
	ownOfferExpiresAt?: Date;
	// The id of the viewer's members row.
	ownMemberId: number;
	// Whether the viewer is on the con's staff. Never for an event that is not a con.
	isOwnStaff: boolean;
	// For a con the viewer may plan or helps at: how many are on its staff and how many blocks still lack people.
	conCounts?: ConCounts;
	// For a con that is over, for everyone: how many visited the stand ("349 standbezoeken").
	visits?: number;
	// For a con, the number of DAC's stand ("F12"), once it is known.
	stand?: string;
};

// Everyone on an event's list: with a spot, offered one, or waiting.
export const countEventList = (loaded: LoadedEvent): number => loaded.signedUp + loaded.offered + loaded.waiting;

type ConCounts = {
	staff: number;
	gaps: number;
	// Whether there are blocks to come and every one of them has enough people ("rooster rond").
	isRosterComplete: boolean;
};

const WEEK_IN_DAYS = 7;

// For the cons among the events: the size of the staff and the gaps in the roster (blocks to come with fewer people
// than the minimum), the cons the viewer is on the staff of, and the number of each stand. Only the event team and a
// con's own staff can read the staff and the roster (RLS), so for anyone else a con gets no counts; its stand is for
// everyone who sees the con.
const loadConStaffing = async (eventIds: number[], ownMemberId: number) => {
	const supabase = getSupabase();
	const [staffResult, settingsResult, blocksResult] = await Promise.all([
		supabase.from('staff').select('event_id, member_id').in('event_id', eventIds).throwOnError(),
		supabase.from('con_editions').select('event_id, min_per_block, stand, team_fills_roster, roster_sent_at').in('event_id', eventIds).throwOnError(),
		supabase
			.from('blocks')
			.select('starts_at, con_edition_days!inner (event_id), roster_entries (count)')
			.in('con_edition_days.event_id', eventIds)
			.throwOnError(),
	]);

	const now = new Date();
	const counts = new Map<number, ConCounts>();
	const stands = new Map(settingsResult.data.map((row) => [row.event_id, row.stand ?? undefined]));
	const ownStaffRows = staffResult.data.filter((row) => row.member_id === ownMemberId);
	const ownStaffEventIds = new Set(ownStaffRows.map((row) => row.event_id));

	for (const eventId of eventIds) {
		const staff = staffResult.data.filter((row) => row.event_id === eventId).length;
		const settings = settingsResult.data.find((row) => row.event_id === eventId);
		const minimum = settings?.min_per_block ?? 1;
		// A roster the event team still deals out has no gaps to warn about yet, and the staff would read it as empty.
		const isDealtOut = settings !== undefined && isRosterHidden(settings);
		let blocksToCome = 0;
		let gaps = 0;

		if (staff === 0) {
			continue;
		}

		for (const block of blocksResult.data) {
			const standing = block.roster_entries[0]?.count ?? 0;

			if (isDealtOut || block.con_edition_days.event_id !== eventId || new Date(block.starts_at) <= now) {
				continue;
			}

			blocksToCome += 1;

			if (standing < minimum) {
				gaps += 1;
			}
		}

		counts.set(eventId, {
			staff,
			gaps,
			isRosterComplete: blocksToCome > 0 && gaps === 0,
		});
	}

	return {
		counts,
		stands,
		ownStaffEventIds,
	};
};

// One sign-up as the events count it: who has a spot, is offered one or waits, and since when. Its member and the end
// of its offer are only there on the viewer's own sign-ups, and on every one for the event team (list_signups()).
type SignUpRow = Pick<Tables<'signups'>, 'id' | 'event_id' | 'member_id' | 'status' | 'created_at' | 'offer_expires_at'>;

// The sign-ups of every event, or of one with `eventId`, in the order they came.
export const loadSignUps = async (eventId?: number): Promise<SignUpRow[]> => {
	const request = getSupabase().rpc('list_signups', undefined, { get: true }).order('created_at').order('id');
	const { data } = await (eventId === undefined ? request : request.eq('event_id', eventId)).throwOnError();

	return data;
};

// The events as the pages use them, from their rows and their sign-ups, in the order they happen. For the cons among
// them it reads their staff, the gaps in their roster and their stand visits. `ownMemberId` is the viewer's member id,
// for their own place on each list.
export const loadEventsFromRows = async (events: EventRow[], signUps: SignUpRow[], ownMemberId: number): Promise<LoadedEvent[]> => {
	const supabase = getSupabase();
	const cons = events.filter((event) => event.kind === 'con');
	const now = new Date();
	const pastConIds = cons.filter((con) => new Date(con.ends_at ?? con.starts_at) < now).map((con) => con.id);
	// stand_visits gives every member the number of visits only; the scans themselves stay with the event team.
	const [conStaffing, visitsResult] = await Promise.all([
		cons.length > 0 ? loadConStaffing(cons.map((con) => con.id), ownMemberId) : undefined,
		pastConIds.length > 0 ? supabase.rpc('stand_visits', { event_ids: pastConIds }, { get: true }).throwOnError() : undefined,
	]);

	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	const loaded: LoadedEvent[] = [];

	for (const event of events) {
		const startsAt = new Date(event.starts_at);
		const endsAt = event.ends_at ? new Date(event.ends_at) : undefined;

		// A weekly event is shown at its next time: from the first time on, a week further until it is today or later.
		// setDate keeps the time of day, also across the change to and from summer time.
		while (event.is_weekly && startsAt < today) {
			startsAt.setDate(startsAt.getDate() + WEEK_IN_DAYS);
			endsAt?.setDate(endsAt.getDate() + WEEK_IN_DAYS);
		}

		const eventSignUps = signUps.filter((signup) => signup.event_id === event.id);
		const waitingList = eventSignUps.filter((signup) => signup.status === 'waitlist');
		const signedUp = eventSignUps.filter((signup) => signup.status === 'signed_up').length;
		const offered = eventSignUps.filter((signup) => signup.status === 'offered').length;
		const own = eventSignUps.find((signup) => signup.member_id === ownMemberId);
		const ownWaitingIndex = waitingList.findIndex((signup) => signup.member_id === ownMemberId);

		loaded.push({
			event,
			photoUrl: event.photo_path ? getEventPhotoUrl(event.photo_path) : undefined,
			startsAt,
			endsAt,
			isPast: !event.is_weekly && (endsAt ?? startsAt) < now,
			signedUp,
			waiting: waitingList.length,
			offered,
			// An offered spot counts as taken, as it does in sign_up().
			isFull: event.signup_limit !== null && signedUp + offered >= event.signup_limit,
			ownStatus: own?.status,
			ownPlace: ownWaitingIndex >= 0 ? ownWaitingIndex + 1 : undefined,
			ownOfferExpiresAt: own?.offer_expires_at ? new Date(own.offer_expires_at) : undefined,
			ownMemberId,
			isOwnStaff: conStaffing?.ownStaffEventIds.has(event.id) ?? false,
			conCounts: conStaffing?.counts.get(event.id),
			visits: visitsResult?.data.find((row) => row.event_id === event.id)?.visits,
			stand: conStaffing?.stands.get(event.id),
		});
	}

	return loaded.toSorted((first, second) => first.startsAt.getTime() - second.startsAt.getTime());
};

// Loads every event the viewer may see, in the order they happen. `ownMemberId` is the viewer's member id, for their
// own place on each list.
const loadEvents = async (ownMemberId: number): Promise<LoadedEvent[]> => {
	const [eventsResult, signUps] = await Promise.all([getSupabase().from('events').select('*').not('starts_at', 'is', null).throwOnError(), loadSignUps()]);

	return loadEventsFromRows(eventsResult.data, signUps, ownMemberId);
};

// Every event under the key ['events', 'list'], one list for "Overzicht", "Concepten", "Mijn aanmeldingen" and "Je
// evenementen" on "Jij", which each show their own part of it, so moving between them loads it once.
export const eventsQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['events', 'list'],
	queryFn: () => loadEvents(ownMemberId),
});

// The hours left until a moment, rounded up, so the last hour still says "nog 1 uur".
const countHoursLeft = (until: Date): number => Math.max(Math.ceil((until.getTime() - Date.now()) / MILLISECONDS_PER_HOUR), 1);

// How many spots are left: "Nog 6 plekken", "Nog 1 plek". An offered spot counts as taken, as it does in sign_up().
const formatSpotsLeft = (limit: number, loaded: LoadedEvent): string => {
	const spotsLeft = limit - loaded.signedUp - loaded.offered;

	return spotsLeft === 1 ? 'Nog 1 plek' : `Nog ${spotsLeft} plekken`;
};

// "1 gat in het rooster", "3 gaten in het rooster".
const formatRosterGaps = (gaps: number): string => `${gaps} ${gaps === 1 ? 'gat' : 'gaten'} in het rooster`;

// The member's own place on a list they wait on, on a card of Start: an offered spot with how long they have to take it
// ("Er is een plek voor je · nog 23 uur"), or their number on the waiting list ("Wachtlijst · plek 3"). Undefined with a
// spot or without a place on the list.
const formatWaitingPlace = (loaded: LoadedEvent): string | undefined => {
	if (loaded.ownStatus === 'offered' && loaded.ownOfferExpiresAt) {
		return `Er is een plek voor je · nog ${countHoursLeft(loaded.ownOfferExpiresAt)} uur`;
	}

	if (loaded.ownStatus === 'waitlist') {
		return `Wachtlijst · plek ${loaded.ownPlace}`;
	}

	return undefined;
};

// A con's staff and roster: "10 staff · 1 gat in het rooster", "4 staff · rooster rond", or "10 staff" while the roster
// is not filled in but has no gaps.
const formatConStaffing = (counts: ConCounts): string => {
	if (counts.isRosterComplete) {
		return `${counts.staff} staff · rooster rond`;
	}

	if (counts.gaps === 0) {
		return `${counts.staff} staff`;
	}

	return `${counts.staff} staff · ${formatRosterGaps(counts.gaps)}`;
};

// Whose list it is, which decides how an event stands there: 'team' gives the event team's numbers ("14 van 20", "10
// staff"), 'member' how it stands for the viewer ("Je bent aangemeld", "Kom langs"), and 'own' the same for the events
// the viewer signed up for, where a past one says "Je was erbij" instead of how many came.
export type EventListView = 'team' | 'member' | 'own';

// How a con stands: when it is over how many visited the stand ("349 standbezoeken"), for everyone. Before that its
// staff and its roster ("10 staff", "1 gat in het rooster"), for who may see them; anyone else is asked to come by the
// stand.
const buildConStatus = (loaded: LoadedEvent, view: EventListView): EventListStatus | undefined => {
	const { conCounts: counts, visits, stand } = loaded;

	if (loaded.isPast) {
		if (visits === undefined) {
			return undefined;
		}

		return { value: visits === 1 ? '1 standbezoek' : `${visits} standbezoeken` };
	}

	if (!counts && view === 'team') {
		return { value: 'Nog geen staff' };
	}

	if (!counts) {
		return {
			value: 'Kom langs',
			detail: stand ? `Stand ${stand}` : 'Op de beursvloer',
		};
	}

	if (counts.isRosterComplete) {
		return {
			value: `${counts.staff} staff`,
			detail: 'Rooster rond',
			tone: 'good',
			icon: 'success',
		};
	}

	if (counts.gaps > 0) {
		return {
			value: `${counts.staff} staff`,
			detail: formatRosterGaps(counts.gaps),
			tone: 'warning',
			icon: 'warning',
		};
	}

	return { value: `${counts.staff} staff` };
};

// The viewer's own place at a coming event: their spot, the offer of one with how long they have to take it, or their
// number on the waiting list. Undefined without a place on its list.
const buildOwnStatus = (loaded: LoadedEvent): EventListStatus | undefined => {
	const { ownStatus, ownOfferExpiresAt, ownPlace } = loaded;
	const limit = loaded.event.signup_limit;

	if (ownStatus === 'signed_up') {
		return {
			value: 'Je bent aangemeld',
			detail: limit === null || loaded.isFull ? undefined : formatSpotsLeft(limit, loaded),
			tone: 'good',
			icon: 'success',
		};
	}

	if (ownStatus === 'offered' && ownOfferExpiresAt) {
		return {
			value: 'Er is een plek voor je',
			detail: `Nog ${countHoursLeft(ownOfferExpiresAt)} uur`,
			tone: 'warning',
			icon: 'clock',
		};
	}

	if (ownStatus === 'waitlist') {
		return {
			value: 'Wachtlijst',
			detail: `Jij bent plek ${ownPlace}`,
			tone: 'warning',
			icon: 'clock',
		};
	}

	return undefined;
};

// How many come to a coming event: full with how many wait, the spots taken and left, or without a limit how many
// signed up. A weekly event without a limit leaves its second line to the list, which says "Elke donderdag" there.
const buildSignUpStatus = (loaded: LoadedEvent, view: EventListView): EventListStatus => {
	const { event, signedUp, offered, waiting } = loaded;
	const limit = event.signup_limit;

	if (loaded.isFull) {
		return {
			value: 'Vol',
			detail: waiting > 0 ? `${waiting} op de wachtlijst` : undefined,
			tone: 'warning',
			icon: 'warning',
		};
	}

	if (limit !== null) {
		const spotsTaken = signedUp + offered;

		return {
			value: `${spotsTaken} van ${limit}`,
			detail: formatSpotsLeft(limit, loaded),
			progress: {
				value: spotsTaken,
				max: limit,
				ariaLabel: `${spotsTaken} van ${limit} plekken bezet`,
			},
		};
	}

	if (view === 'team') {
		return {
			value: `${signedUp} aangemeld`,
			detail: event.is_weekly ? undefined : 'Geen limiet',
		};
	}

	return {
		value: signedUp === 1 ? '1 gaat' : `${signedUp} gaan`,
		detail: event.is_weekly ? undefined : 'Aanmelden kan',
	};
};

// How one event stands in a list, for whoever's list it is.
const buildEventStatus = (loaded: LoadedEvent, view: EventListView): EventListStatus | undefined => {
	const { event, signedUp } = loaded;

	if (event.status === 'concept') {
		return {
			value: 'Concept',
			detail: 'Nog niet gepubliceerd',
			tone: 'muted',
			icon: 'edit',
		};
	}

	if (event.kind === 'con') {
		return buildConStatus(loaded, view);
	}

	if (loaded.isPast && view === 'own') {
		return { value: 'Je was erbij' };
	}

	if (loaded.isPast) {
		return { value: signedUp === 1 ? '1 kwam' : `${signedUp} kwamen` };
	}

	const ownStatus = view === 'team' ? undefined : buildOwnStatus(loaded);

	return ownStatus ?? buildSignUpStatus(loaded, view);
};

// Where an event opens from a list: its page, and a con that is still a draft the steps it is made in.
const buildEventUrl = (event: EventRow): string => (
	event.kind === 'con' && event.status === 'concept' ? buildEditEventUrl(event) : buildEventPageUrl(event.id)
);

// One event as a row of EventList.
export const toEventListItem = (loaded: LoadedEvent, view: EventListView, actions?: MenuItem[]): EventListItem => {
	const { event } = loaded;

	return {
		id: String(event.id),
		title: event.name,
		kind: event.kind,
		startsAt: loaded.startsAt.toISOString(),
		endsAt: loaded.endsAt?.toISOString(),
		isWeekly: event.is_weekly,
		place: event.place ?? undefined,
		photoUrl: loaded.photoUrl,
		status: buildEventStatus(loaded, view),
		url: buildEventUrl(event),
		actions,
	};
};

// Whose card it is, which decides what its pill says.
export type EventCardViewer = {
	// Whether the viewer plans events (edit access to "Evenementen"): then the pill gives the event team's numbers
	// instead of the viewer's own place.
	isEventTeam: boolean;
	// The viewer's first shift still to come, when the event is a con they stand at.
	ownShift?: OwnShift;
};

// The event team's pill: a draft says so ("Concept · nog niet gepubliceerd"), a con its staff and roster ("10 staff · 1
// gat in het rooster" with a clock), a full event its waiting list, any other how many signed up ("14 van 20
// aangemeld", "31 aangemeld").
const buildEventTeamCardStatus = (loaded: LoadedEvent): TagProps | undefined => {
	const { event, signedUp, waiting } = loaded;

	if (event.status === 'concept') {
		return { value: 'Concept · nog niet gepubliceerd' };
	}

	if (event.kind === 'con') {
		const counts = loaded.conCounts;

		if (!counts) {
			return undefined;
		}

		if (counts.gaps > 0) {
			return {
				value: formatConStaffing(counts),
				tone: 'yellow',
				icon: 'clock',
			};
		}

		return {
			value: formatConStaffing(counts),
			icon: 'users',
		};
	}

	if (loaded.isFull) {
		return {
			value: formatFull(waiting),
			tone: 'yellow',
			icon: 'clock',
		};
	}

	return {
		value: event.signup_limit === null ? `${signedUp} aangemeld` : `${signedUp} van ${event.signup_limit} aangemeld`,
		icon: 'users',
	};
};

// A member's pill: their own place first ("Aangemeld" with a check, "Wachtlijst · plek 3" with a clock), at a con their
// shift ("Je shift za 10:00 – 14:00") or else the stand ("Kom langs bij de stand"), otherwise how many come ("23
// aangemeld") or how many spots are left ("Nog 5 plekken", "Vol · 3 op de wachtlijst" with a clock).
const buildMemberCardStatus = (loaded: LoadedEvent, ownShift: OwnShift | undefined): TagProps | undefined => {
	const { event, signedUp, waiting } = loaded;

	if (event.kind === 'con' && ownShift) {
		return { value: `Je shift ${formatDate(ownShift.day.date, 'shortWeekday')} ${formatTimeSpan(ownShift.startsAt, ownShift.endsAt)}` };
	}

	if (event.kind === 'con') {
		return loaded.isOwnStaff ? undefined : { value: 'Kom langs bij de stand' };
	}

	if (loaded.ownStatus === 'signed_up') {
		return {
			value: 'Aangemeld',
			tone: 'good',
			icon: 'check',
		};
	}

	const waitingPlace = formatWaitingPlace(loaded);

	if (waitingPlace) {
		return {
			value: waitingPlace,
			tone: 'yellow',
			icon: 'clock',
		};
	}

	if (loaded.isFull) {
		return {
			value: formatFull(waiting),
			tone: 'yellow',
			icon: 'clock',
		};
	}

	if (event.signup_limit === null) {
		return {
			value: `${signedUp} aangemeld`,
			icon: 'users',
		};
	}

	return { value: formatSpotsLeft(event.signup_limit, loaded) };
};

// One coming event as a card under "Op de planning" on Start: how soon ("Over 10 dagen"), when ("Zo 29 nov · 13:00 –
// 18:00", every week "Elke donderdag · 20:00", for a con its days "21 – 22 november"), where, its photo or the picture
// of its kind, and its pill, for the event team or for a member (`viewer`). `now` is the moment the page shows.
export const toEventCard = (loaded: LoadedEvent, now: Date, viewer: EventCardViewer): EventCardProps => {
	const { event, startsAt, endsAt } = loaded;
	const countdown = formatDaysUntil(startsAt, now);
	let timeLabel: string;

	if (event.kind === 'con') {
		timeLabel = formatDaysWithMonth(startsAt, endsAt ?? startsAt);
	} else if (event.is_weekly) {
		timeLabel = `Elke ${formatDate(startsAt, 'weekday')} · ${formatDate(startsAt, 'time')}`;
	} else {
		timeLabel = formatEventDateLine(startsAt, endsAt);
	}

	return {
		title: event.name,
		countdown: capitalize(countdown),
		timeLabel,
		placeLabel: formatEventPlace(event.kind, event.place),
		media: loaded.photoUrl ? { src: loaded.photoUrl } : undefined,
		placeholder: getEventPlaceholder(event.kind),
		url: buildEventPageUrl(event.id),
		status: viewer.isEventTeam ? buildEventTeamCardStatus(loaded) : buildMemberCardStatus(loaded, viewer.ownShift),
	};
};

// One person on the list, with what event_people gives about them.
export type SignUpPerson = {
	// The sign-up's own id, also for a sign-up whose member is gone.
	id: number;
	// Their name as the dashboard shows it, or "Verwijderd lid".
	name: string;
	// Their Discord photo. Defaults to none: Amelia shows.
	avatarUrl?: string;
	// Their rank. Defaults to none, for a member who left.
	rank?: Rank;
	// Where they stand: a spot, a spot offered, or the waiting list.
	status: Enums<'signup_status'>;
	// When they signed up.
	since: string;
};

// Everything the page shows about one event.
export type EventDetails = {
	loaded: LoadedEvent;
	programme: Tables<'programme_items'>[];
	// Everyone on the list, for the event team's "Aanmeldingen". Only the event team is told whose sign-up it is: anyone
	// else finds at most their own name in it, and no screen of theirs draws this list.
	people: SignUpPerson[];
	// The first five with a spot, in the order they signed up, by the photo on their card, as the site shows them
	// (who_goes()): empty for whoever is not a member in the Discord server. "Wie komt" draws them, without a name.
	faces: AvatarProps[];
	// The names of the hosts and the maker, and for the event team also of everyone on the list, by member id.
	names: Map<number, string>;
	// The exact address, only for those with a spot and the event team.
	address?: string;
	// For a con: its days, staff, roster and packing list. Null for any other event.
	edition: LoadedConEdition | null;
};

// The event and its sign-ups are read here once. A con then comes with its edition, whose own query (shared with other
// screens) reads them again and holds the programme. Any other event is built from these rows, and its programme is
// read on its own.
const loadEventDetails = async (eventId: number, ownMemberId: number, client: QueryClient): Promise<EventDetails | null> => {
	const supabase = getSupabase();
	const [eventResult, peopleResult, signUps, addressResult] = await Promise.all([
		// Only a draft of a con can be without a date, and it is made in its steps, not shown here.
		supabase.from('events').select('*').eq('id', eventId).not('starts_at', 'is', null).maybeSingle().throwOnError(),
		supabase.rpc('event_people', { target_event: eventId }, { get: true }).throwOnError(),
		loadSignUps(eventId),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle().throwOnError(),
	]);
	const event = eventResult.data;

	if (!event) {
		return null;
	}

	// who_goes() asks by slug, so it waits for the event.
	const [edition, whoGoes] = await Promise.all([
		event.kind === 'con' ? client.query(conEditionQuery(eventId, ownMemberId)) : null,
		loadWhoGoes(supabase, [event.slug]),
	]);
	const [loaded] = edition ? [edition.loaded] : await loadEventsFromRows([event], signUps, ownMemberId);
	const programme = edition ? edition.programme : await loadProgramme(eventId);

	if (!loaded) {
		return null;
	}

	const peopleById = new Map(peopleResult.data.map((person) => [person.member_id, person]));
	const people: SignUpPerson[] = signUps.map((signup) => {
		// A sign-up of an event long over can have lost its member, and for anyone not on the event team someone else's
		// has none (list_signups()): it still counts, as "Verwijderd lid".
		const person = signup.member_id === null ? undefined : peopleById.get(signup.member_id);

		return {
			id: signup.id,
			name: person?.name ?? 'Verwijderd lid',
			avatarUrl: person?.avatar_url ?? undefined,
			rank: person?.rank ?? undefined,
			status: signup.status,
			since: signup.created_at,
		};
	});

	return {
		loaded,
		programme,
		people,
		faces: whoGoes.get(event.slug)?.faces ?? [],
		names: new Map(peopleResult.data.map((person) => [person.member_id, person.name])),
		address: addressResult.data?.address,
		edition,
	};
};

// One event as its page shows it, for a member the event and the sign-up and for the event team its tabs; null when
// there is no such event or the viewer may not see it. A con comes from conEditionQuery, which "Meenemen", "Mijn
// blokken" and Start share, so every save about events loads both again.
export const eventDetailsQuery = (eventId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', eventId, 'details'],
	queryFn: ({ client }) => loadEventDetails(eventId, ownMemberId, client),
});

const publishEvent = async (eventId: number): Promise<void> => {
	await getSupabase().from('events').update({ status: 'published' }).eq('id', eventId).throwOnError();
};

// Publishes a draft: "Publiceren" on its page. It then shows on the site and in the agenda.
export const usePublishEvent = () => useSave({
	save: publishEvent,
	success: 'Gepubliceerd. Het staat op de site en in de agenda.',
	failure: 'Publiceren lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// An event to delete, as the question before it names it.
export type EventToDelete = {
	id: number;
	name: string;
	// Where its photo is in Storage, or null without one.
	photoPath: string | null;
	// When it starts. Defaults to none: a draft without a date.
	startsAt?: Date;
	place: string | null;
	// Everyone on its list, who hears that it is deleted.
	listCount: number;
};

export const toEventToDelete = (loaded: LoadedEvent): EventToDelete => ({
	id: loaded.event.id,
	name: loaded.event.name,
	photoPath: loaded.event.photo_path,
	startsAt: loaded.startsAt,
	place: loaded.event.place,
	listCount: countEventList(loaded),
});

// The event to delete, and a word to everyone on its list.
type EventDeletion = {
	event: EventToDelete;
	// What everyone on its list reads with the notification.
	message?: string;
};

// The database tells the list and deletes the event in one step (delete_event), so nobody is told about an event that
// stays. The photo is removed from Storage after that.
const deleteEvent = async ({ event, message }: EventDeletion): Promise<void> => {
	await getSupabase().rpc('delete_event', {
		target_event: event.id,
		message,
	}).throwOnError();

	if (event.photoPath) {
		await removeImage(EVENT_PHOTO_BUCKET, event.photoPath);
	}
};

// Deletes an event through delete_event(), with a word to everyone on its list: "Verwijderen" from its ⋯ menu. Its
// costs are gone from Geld too, so 'money' loads again with 'events'.
export const useDeleteEvent = () => useSave({
	save: deleteEvent,
	success: ({ event: { name, listCount } }) => {
		const told = listCount === 1 ? 'De aanmelding kreeg een melding.' : `De ${listCount} aanmeldingen kregen een melding.`;

		return listCount > 0 ? `${name} is verwijderd. ${told}` : `${name} is verwijderd.`;
	},
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['events'], ['money']],
});
