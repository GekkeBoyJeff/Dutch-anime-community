// The events as the dashboard shows them: every event the signed-in member may see, with their own place on its list
// and, for a con, how many staff it has and how many blocks are short, as an item of EventList or a card of Start; and
// one event as its page shows it, publishing it and deleting it. Which events come back is decided by RLS on events (a
// draft only for the event team); the people on an event's list come through event_people(), because a member may not
// read the members table, and the exact address only for those with a spot and the event team (RLS). The event team
// publishes and deletes; every save about events loads everything under 'events' again.

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { conEditionQuery } from '@/data/events/conEdition';
import type { LoadedConEdition } from '@/data/events/conEdition';
import { EVENT_PHOTO_BUCKET, getEventPhotoUrl } from '@/data/events/eventPhotos';
import { getSupabase } from '@/data/supabase';
import { removeImage } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import { buildEventPageUrl } from '@/lib/events/buildEventUrls';
import type { OwnShift } from '@/lib/events/calculateRoster';
import { formatEventPlace, getEventPlaceholder } from '@/lib/events/eventKinds';
import { formatEventDateLine } from '@/lib/events/formatEventDateLine';
import { formatDate, formatDaysUntil, formatDaysWithMonth, formatTimeSpan, formatWeekday } from '@/lib/formatDates';
import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { EventCardProps } from '@/materials/components/EventCard/EventCard';
import type { MenuItem } from '@/materials/components/Menu/Menu';
import type { EventListItem } from '@/materials/dashboard/EventList/EventList';
import type { SignupPerson } from '@/materials/dashboard/events/SignupList/SignupList';
import type { Enums, Tables } from '@/types/database.types';

export type EventRow = Tables<'events'>;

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
// than the minimum), and the cons the viewer is on the staff of. Only the event team and a con's own staff can read the
// staff and the roster (RLS); for anyone else a con gets no counts.
const loadConStaffing = async (eventIds: number[], ownMemberId: number) => {
	const supabase = getSupabase();
	const [staffResult, settingsResult, blocksResult] = await Promise.all([
		supabase.from('staff').select('event_id, member_id').in('event_id', eventIds).throwOnError(),
		supabase.from('con_editions').select('event_id, min_per_block').in('event_id', eventIds).throwOnError(),
		supabase
			.from('blocks')
			.select('starts_at, con_edition_days!inner (event_id), roster_entries (count)')
			.in('con_edition_days.event_id', eventIds)
			.throwOnError(),
	]);

	const now = new Date();
	const counts = new Map<number, ConCounts>();
	const ownStaffRows = staffResult.data.filter((row) => row.member_id === ownMemberId);
	const ownStaffEventIds = new Set(ownStaffRows.map((row) => row.event_id));

	for (const eventId of eventIds) {
		const staff = staffResult.data.filter((row) => row.event_id === eventId).length;
		const minimum = settingsResult.data.find((row) => row.event_id === eventId)?.min_per_block ?? 1;
		let blocksToCome = 0;
		let gaps = 0;

		if (staff === 0) {
			continue;
		}

		for (const block of blocksResult.data) {
			const standing = block.roster_entries[0]?.count ?? 0;

			if (block.con_edition_days.event_id !== eventId || new Date(block.starts_at) <= now) {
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
		ownStaffEventIds,
	};
};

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

	const [eventsResult, signupsResult] = await Promise.all([eventsRequest.throwOnError(), signupsRequest.throwOnError()]);

	const cons = eventsResult.data.filter((event) => event.kind === 'con');
	const now = new Date();
	const pastConIds = cons.filter((con) => new Date(con.ends_at ?? con.starts_at) < now).map((con) => con.id);
	// stand_visits gives every member the number of visits only; the scans themselves stay with the event team.
	const [conStaffing, visitsResult] = await Promise.all([
		cons.length > 0 ? loadConStaffing(cons.map((con) => con.id), ownMemberId) : undefined,
		pastConIds.length > 0 ? supabase.rpc('stand_visits', { event_ids: pastConIds }).throwOnError() : undefined,
	]);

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
			isOwnStaff: conStaffing?.ownStaffEventIds.has(event.id) ?? false,
			conCounts: conStaffing?.counts.get(event.id),
			visits: visitsResult?.data.find((row) => row.event_id === event.id)?.visits,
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

// The member's own place on a list they wait on: an offered spot with how long they have to take it ("Er is een plek
// voor je · nog 23 uur", rounded up, so the last hour still says "nog 1 uur"), or their number on the waiting list
// ("Wachtlijst · plek 3"). Undefined with a spot or without a place on the list.
const formatWaitingPlace = (loaded: LoadedEvent): string | undefined => {
	if (loaded.ownStatus === 'offered' && loaded.ownOfferExpiresAt) {
		const hoursLeft = Math.max(Math.ceil((loaded.ownOfferExpiresAt.getTime() - Date.now()) / HOUR_IN_MS), 1);

		return `Er is een plek voor je · nog ${hoursLeft} uur`;
	}

	if (loaded.ownStatus === 'waitlist') {
		return `Wachtlijst · plek ${loaded.ownPlace}`;
	}

	return undefined;
};

// A full event: "Vol · 3 op de wachtlijst", or "Vol" when nobody waits.
const formatFull = (waiting: number): string => (waiting > 0 ? `Vol · ${waiting} op de wachtlijst` : 'Vol');

// A con's staff and roster: "10 staff · 1 gat in het rooster", "4 staff · rooster rond", or "10 staff" while the roster
// is not filled in but has no gaps.
const formatConStaffing = (counts: ConCounts): string => {
	if (counts.isRosterComplete) {
		return `${counts.staff} staff · rooster rond`;
	}

	if (counts.gaps === 0) {
		return `${counts.staff} staff`;
	}

	return `${counts.staff} staff · ${counts.gaps} ${counts.gaps === 1 ? 'gat' : 'gaten'} in het rooster`;
};

// The line about who comes, and the bar for an event with a limit.
type EventStatus = {
	status?: EventListItem['status'];
	filled?: EventListItem['filled'];
};

// What the line about who comes says, with its tone and the bar, for one event in a list. `isOwnList` is for Mijn
// aanmeldingen and Jij, where a past event says "Je was erbij" instead of how many came.
const buildEventStatus = (loaded: LoadedEvent, isOwnList: boolean): EventStatus => {
	const { event, signedUp, waiting } = loaded;
	const limit = event.signup_limit;

	if (event.status === 'concept') {
		return { status: { text: 'Concept · nog niet gepubliceerd' } };
	}

	// A con that is over says how many visited the stand ("349 standbezoeken"), for everyone. A con to come counts its
	// staff and its roster ("10 staff · 1 gat in het rooster", "4 staff · rooster rond"), for who may see them; anyone
	// else is asked to come by the stand ("Kom langs bij de stand"), as on Start.
	if (event.kind === 'con') {
		const counts = loaded.conCounts;

		if (loaded.isPast) {
			if (loaded.visits === undefined) {
				return {};
			}

			return { status: { text: loaded.visits === 1 ? '1 standbezoek' : `${loaded.visits} standbezoeken` } };
		}

		if (!counts) {
			return { status: { text: 'Kom langs bij de stand' } };
		}

		if (counts.isRosterComplete) {
			return {
				status: {
					text: formatConStaffing(counts),
					tone: 'good',
				},
			};
		}

		if (counts.gaps > 0) {
			return {
				status: {
					text: formatConStaffing(counts),
					tone: 'warning',
				},
			};
		}

		return { status: { text: formatConStaffing(counts) } };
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

	const waitingPlace = formatWaitingPlace(loaded);

	if (waitingPlace) {
		return {
			status: {
				text: waitingPlace,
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
				text: formatFull(waiting),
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

// Whose card it is, which decides what its pill says.
export type EventCardViewer = {
	// Whether the viewer plans events (edit access to "Evenementen"): then the pill gives the event team's numbers
	// instead of the viewer's own place.
	isEventTeam: boolean;
	// The viewer's first shift still to come, when the event is a con they stand at. Defaults to none.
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
		return { value: `Je shift ${formatWeekday(ownShift.day, true)} ${formatTimeSpan(ownShift.startsAt, ownShift.endsAt)}` };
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

	// An offered spot counts as taken, as it does in sign_up().
	const spotsLeft = event.signup_limit - signedUp - loaded.offered;

	return { value: spotsLeft === 1 ? 'Nog 1 plek' : `Nog ${spotsLeft} plekken` };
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
		countdown: `${countdown.charAt(0).toUpperCase()}${countdown.slice(1)}`,
		timeLabel,
		placeLabel: formatEventPlace(event.kind, event.place),
		media: loaded.photoUrl ? { src: loaded.photoUrl } : undefined,
		placeholder: getEventPlaceholder(event.kind),
		url: buildEventPageUrl(event.id),
		status: viewer.isEventTeam ? buildEventTeamCardStatus(loaded) : buildMemberCardStatus(loaded, viewer.ownShift),
	};
};

// Everything the page shows about one event.
export type EventDetails = {
	loaded: LoadedEvent;
	programme: Tables<'programme_items'>[];
	people: SignupPerson[];
	// The names of the people on the event (hosts, the maker, who signed up), by member id.
	names: Map<number, string>;
	// The exact address, only for those with a spot and the event team.
	address?: string;
	// For a con: its days, staff, roster and packing list. Null for any other event.
	edition: LoadedConEdition | null;
};

// The event's kind comes first: a con is loaded with its con (which holds the event), any other event on its own, so
// the event is read once.
const loadEventDetails = async (eventId: number, ownMemberId: number, client: QueryClient): Promise<EventDetails | null> => {
	const supabase = getSupabase();
	const [kindResult, programmeResult, peopleResult, signupsResult, addressResult] = await Promise.all([
		supabase.from('events').select('kind').eq('id', eventId).maybeSingle().throwOnError(),
		supabase.from('programme_items').select('*').eq('event_id', eventId).order('starts_at').order('id').throwOnError(),
		supabase.rpc('event_people', { target_event: eventId }).throwOnError(),
		supabase.from('signups').select('id, member_id, status, created_at').eq('event_id', eventId).order('created_at').order('id').throwOnError(),
		supabase.from('event_addresses').select('address').eq('event_id', eventId).maybeSingle().throwOnError(),
	]);

	if (!kindResult.data) {
		return null;
	}

	const edition = kindResult.data.kind === 'con' ? await client.query(conEditionQuery(eventId, ownMemberId)) : null;
	const loaded = edition ? edition.loaded : (await loadEvents(ownMemberId, eventId))[0];

	if (!loaded) {
		return null;
	}

	const peopleById = new Map(peopleResult.data.map((person) => [person.member_id, person]));
	const people: SignupPerson[] = signupsResult.data.map((signup) => {
		// A sign-up of an event long over can have lost its member: it still counts, as "Verwijderd lid".
		const person = signup.member_id === null ? undefined : peopleById.get(signup.member_id);

		return {
			id: signup.id,
			name: person?.name ?? 'Verwijderd lid',
			avatarUrl: person?.avatar_url ?? undefined,
			rank: person?.rank,
			status: signup.status,
			since: signup.created_at,
		};
	});

	return {
		loaded,
		programme: programmeResult.data,
		people,
		names: new Map(peopleResult.data.map((person) => [person.member_id, person.name])),
		address: addressResult.data?.address,
		edition,
	};
};

// One event as its page shows it, for a member the event and the sign-up and for the event team its tabs; null when
// there is no such event or the viewer may not see it. A con comes from conEditionQuery, which "Meenemen", "Mijn
// blokken" and the scanner share, so every save about events loads both again.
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

// The event to delete, and a word to everyone on its list.
type EventDeletion = {
	loaded: LoadedEvent;
	// What everyone on its list reads with the notification. Defaults to none.
	message?: string;
};

// The database tells the list and deletes the event in one step (delete_event), so nobody is told about an event that
// stays. The photo is removed from Storage after that.
const deleteEvent = async ({ loaded, message }: EventDeletion): Promise<void> => {
	await getSupabase().rpc('delete_event', {
		target_event: loaded.event.id,
		message,
	}).throwOnError();

	if (loaded.event.photo_path) {
		await removeImage(EVENT_PHOTO_BUCKET, loaded.event.photo_path);
	}
};

// Deletes an event through delete_event(), with a word to everyone on its list: "Verwijderen" from its ⋯ menu. Its
// costs are gone from Geld too, so 'money' loads again with 'events'.
export const useDeleteEvent = () => useSave({
	save: deleteEvent,
	success: ({ loaded }) => {
		const listCount = countEventList(loaded);
		const told = listCount === 1 ? 'De aanmelding kreeg een melding.' : `De ${listCount} aanmeldingen kregen een melding.`;

		return listCount > 0 ? `${loaded.event.name} is verwijderd. ${told}` : `${loaded.event.name} is verwijderd.`;
	},
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['events'], ['money']],
});
