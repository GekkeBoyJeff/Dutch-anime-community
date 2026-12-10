// What: loads the events of Evenementen with what the pages say about them: how many signed up, how many wait, and
// whether the viewer is on the list.
// Why: "Overzicht", "Mijn aanmeldingen", "Concepten", an event's page, "Jij" and "Start" all read events this way, so
// the numbers agree everywhere. Which events come back is decided by the database: a draft only for the event team
// (RLS on events). The viewer's member id comes from useDashboard().own, so their own row is not looked up again.
// Use: const events = useQuery(eventsQuery(own.id)); or await loadEvents(own.id), and for one event
// loadEvents(own.id, eventId).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { buildSiteUrl } from '@/lib/buildSiteUrl';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import type { EventListItem } from '@/materials/dashboard/EventList/EventList';
import type { Database } from '@/types/database.types';

export type EventRow = Database['public']['Tables']['events']['Row'];

type SignupStatus = Database['public']['Enums']['signup_status'];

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
	ownStatus?: SignupStatus;
	ownPlace?: number;
	// Until when the viewer can take the spot they were offered ("Er is een plek voor je · nog 23 uur").
	ownOfferExpiresAt?: Date;
	// The id of the viewer's members row.
	ownMemberId: number;
	// For a con the viewer may plan or helps at: how many are on its staff and how many blocks still lack people.
	conCounts?: ConCounts;
	// For a con that is over, for everyone: how many visited the stand ("349 standbezoeken").
	visits?: number;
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
const HOUR_IN_MS = 60 * 60 * 1000;

// For the cons among the events: the size of the staff and the gaps in the roster (blocks to come with fewer people
// than the minimum). Only the event team and a con's own staff can read the staff and the roster (RLS); for anyone
// else a con gets no counts.
const loadConCounts = async (eventIds: number[]): Promise<Map<number, ConCounts>> => {
	const supabase = getSupabase();
	const [staffResult, settingsResult, blocksResult] = await Promise.all([
		supabase.from('staff').select('event_id').in('event_id', eventIds),
		supabase.from('conventions').select('event_id, min_per_block').in('event_id', eventIds),
		supabase
			.from('blocks')
			.select('starts_at, convention_days!inner (event_id), roster_entries (count)')
			.in('convention_days.event_id', eventIds),
	]);

	for (const result of [staffResult, settingsResult, blocksResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	const now = new Date();
	const counts = new Map<number, ConCounts>();

	for (const eventId of eventIds) {
		const staff = (staffResult.data ?? []).filter((row) => row.event_id === eventId).length;
		const minimum = (settingsResult.data ?? []).find((row) => row.event_id === eventId)?.min_per_block ?? 1;
		let blocksToCome = 0;
		let gaps = 0;

		if (staff === 0) {
			continue;
		}

		for (const block of blocksResult.data ?? []) {
			const standing = block.roster_entries[0]?.count ?? 0;

			if (block.convention_days.event_id !== eventId || new Date(block.starts_at) <= now) {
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

	return counts;
};

// The address of an event photo. The bucket is public, so the address works without signing in.
export const getEventPhotoUrl = (path: string): string => getSupabase().storage.from('event-photos').getPublicUrl(path).data.publicUrl;

// Loads every event the viewer may see, or only one with `eventId`, in the order they happen. `ownMemberId` is the
// viewer's member id, for their own place on each list.
export const loadEvents = async (ownMemberId: number, eventId?: number): Promise<LoadedEvent[]> => {
	const supabase = getSupabase();
	let eventsRequest = supabase.from('events').select('*');
	let signupsRequest = supabase
		.from('signups')
		.select('event_id, member_id, status, created_at, offer_expires_at')
		.order('created_at')
		.order('id');

	if (eventId !== undefined) {
		eventsRequest = eventsRequest.eq('id', eventId);
		signupsRequest = signupsRequest.eq('event_id', eventId);
	}

	const [eventsResult, signupsResult] = await Promise.all([eventsRequest, signupsRequest]);

	if (eventsResult.error) {
		throw eventsResult.error;
	}

	if (signupsResult.error) {
		throw signupsResult.error;
	}

	const cons = eventsResult.data.filter((event) => event.kind === 'con');
	const now = new Date();
	const pastConIds = cons.filter((con) => new Date(con.ends_at ?? con.starts_at) < now).map((con) => con.id);
	// stand_visits gives every member the number of visits only; the scans themselves stay with the event team.
	const [conCounts, visitsResult] = await Promise.all([
		cons.length > 0 ? loadConCounts(cons.map((con) => con.id)) : new Map<number, ConCounts>(),
		pastConIds.length > 0 ? supabase.rpc('stand_visits', { event_ids: pastConIds }) : undefined,
	]);

	if (visitsResult?.error) {
		throw visitsResult.error;
	}
	const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
	const loaded: LoadedEvent[] = [];

	for (const event of eventsResult.data) {
		const startsAt = new Date(event.starts_at);
		const endsAt = event.ends_at ? new Date(event.ends_at) : undefined;

		// A weekly event is shown at its next time: from the first time on, a week further until it is today or later.
		// setDate keeps the time of day, also across the change to and from summer time.
		while (event.is_weekly && startsAt < today) {
			startsAt.setDate(startsAt.getDate() + WEEK_IN_DAYS);
			endsAt?.setDate(endsAt.getDate() + WEEK_IN_DAYS);
		}

		const signups = signupsResult.data.filter((signup) => signup.event_id === event.id);
		const waitingList = signups.filter((signup) => signup.status === 'waitlist');
		const signedUp = signups.filter((signup) => signup.status === 'signed_up').length;
		const offered = signups.filter((signup) => signup.status === 'offered').length;
		const own = signups.find((signup) => signup.member_id === ownMemberId);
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
			conCounts: conCounts.get(event.id),
			visits: visitsResult?.data?.find((row) => row.event_id === event.id)?.visits,
		});
	}

	return loaded.toSorted((first, second) => first.startsAt.getTime() - second.startsAt.getTime());
};

// Every event under the key ['events', 'list'], one list for "Overzicht", "Concepten", "Mijn aanmeldingen" and "Je
// evenementen" on "Jij", which each show their own part of it, so moving between them loads it once.
export const eventsQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['events', 'list'],
	queryFn: () => loadEvents(ownMemberId),
});

// The address of an event's page in the dashboard. It is one static page that reads ?id=, because the site is a
// static export and the events are made after it is built.
export const buildEventPageUrl = (id: number): string => `/dashboard/evenementen/evenement/?id=${id}`;

// The line about who comes, and the bar for an event with a limit.
type EventStatus = {
	status?: EventListItem['status'];
	filled?: EventListItem['filled'];
};

// The address of the event's own page on the public site, to share and to put in a calendar.
export const buildEventSiteUrl = (slug: string): string => buildSiteUrl(`/events/${slug}/`);

// What the line about who comes says, with its tone and the bar, for one event in a list. `isOwnList` is for Mijn
// aanmeldingen and Jij, where a past event says "Je was erbij" instead of how many came.
const buildEventStatus = (loaded: LoadedEvent, isOwnList: boolean): EventStatus => {
	const { event, signedUp, waiting } = loaded;
	const limit = event.signup_limit;

	if (event.status === 'concept') {
		return { status: { text: 'Concept · nog niet gepubliceerd' } };
	}

	// A con that is over says how many visited the stand ("349 standbezoeken"), for everyone. A con to come counts its
	// staff and its roster ("10 staff · 1 gat in het rooster", "4 staff · rooster rond"), for who may see them.
	if (event.kind === 'con') {
		const counts = loaded.conCounts;

		if (loaded.isPast) {
			if (loaded.visits === undefined) {
				return {};
			}

			return { status: { text: loaded.visits === 1 ? '1 standbezoek' : `${loaded.visits} standbezoeken` } };
		}

		if (!counts) {
			return {};
		}

		if (counts.isRosterComplete) {
			return {
				status: {
					text: `${counts.staff} staff · rooster rond`,
					tone: 'good',
				},
			};
		}

		if (counts.gaps === 0) {
			return { status: { text: `${counts.staff} staff` } };
		}

		return {
			status: {
				text: `${counts.staff} staff · ${counts.gaps} ${counts.gaps === 1 ? 'gat' : 'gaten'} in het rooster`,
				tone: 'warning',
			},
		};
	}

	if (loaded.isPast) {
		if (isOwnList) {
			return { status: { text: 'Je was erbij' } };
		}

		return { status: { text: signedUp === 1 ? '1 kwam' : `${signedUp} kwamen` } };
	}

	if (loaded.ownStatus === 'signed_up') {
		return {
			status: {
				text: 'Je bent aangemeld',
				tone: 'good',
			},
		};
	}

	if (loaded.ownStatus === 'offered' && loaded.ownOfferExpiresAt) {
		// Rounded up, so the last hour still says "nog 1 uur" instead of "nog 0 uur".
		const hoursLeft = Math.max(Math.ceil((loaded.ownOfferExpiresAt.getTime() - Date.now()) / HOUR_IN_MS), 1);

		return {
			status: {
				text: `Er is een plek voor je · nog ${hoursLeft} uur`,
				tone: 'warning',
			},
		};
	}

	if (loaded.ownStatus === 'waitlist') {
		return {
			status: {
				text: `Wachtlijst · plek ${loaded.ownPlace}`,
				tone: 'warning',
			},
		};
	}

	if (limit === null) {
		return { status: { text: `${signedUp} aangemeld · geen limiet` } };
	}

	const filled = {
		value: signedUp,
		max: limit,
	};

	if (loaded.isFull) {
		return {
			status: {
				text: waiting > 0 ? `Vol · ${waiting} op de wachtlijst` : 'Vol',
				tone: 'warning',
			},
			filled,
		};
	}

	return {
		status: { text: `${signedUp} van ${limit} aangemeld` },
		filled,
	};
};

// One event as a row of EventList.
export const toEventListItem = (loaded: LoadedEvent, isOwnList: boolean, actions?: MenuItem[]): EventListItem => {
	const { event } = loaded;
	let tag: EventListItem['tag'];

	if (event.status === 'concept') {
		tag = { value: 'Concept' };
	} else if (loaded.isFull && !loaded.isPast) {
		tag = {
			value: 'Vol',
			tone: 'yellow',
		};
	}

	return {
		id: String(event.id),
		title: event.name,
		kind: event.kind,
		startsAt: loaded.startsAt.toISOString(),
		endsAt: loaded.endsAt?.toISOString(),
		isWeekly: event.is_weekly,
		place: event.place ?? undefined,
		photoUrl: loaded.photoUrl,
		tag,
		url: buildEventPageUrl(event.id),
		actions,
		...buildEventStatus(loaded, isOwnList),
	};
};
