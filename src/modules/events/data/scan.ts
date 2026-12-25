// Scanning member cards at the stand of a con or at a meetup ("Kaart scannen"): the event the scanner counts for today
// with its scans, counting a visitor (by the code on their card, or found by name), taking a visit back, and the
// numbers of a con day on "Start". Whoever may use Apps scans on the day of a published con or meetup, beside the con's own staff and, at a
// meetup, the event team; a visitor counts once per event: the database decides both (can_scan(), count_visit()). The
// con's staff and the event team read the scans table itself (RLS); the scanner reads them through event_scans(), with
// names.

import type { PostgrestError } from '@supabase/supabase-js';
import { onlineManager, queryOptions, useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { MILLISECONDS_PER_DAY } from '@/lib/durations';
import { getDutchDay, parseDutchDateTime } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import { findConDayOn, getNextDay } from '@/modules/events/lib/calculateConDay';
import type { Database } from '@/types/database.types';

// One scan of the event as the scanner lists it: the visitor, the day (in the Netherlands) and the moment they were
// counted. Written out because the generated type of a function's columns says none can be empty, and a visitor's
// handle and card photo can be.
export type EventScan = {
	member_id: number;
	scanned_on: string;
	scanned_at: string;
	name: string;
	handle: string | null;
	photo_url: string | null;
};

// What a scan answers: whether it counted now, the visitor, when and on which day they were counted at this event, and
// what the scanner shows about them. Whether the visitor is banned and their favourite anime come only with a scanned
// card (count_visit() leaves them empty for a visitor counted by name). The generated type of card_scan makes every
// field nullable, as it does for any composite type; count_visit() always fills the others, so the answer is read in
// this shape.
export type ScanResult = {
	is_counted: boolean;
	member_id: number;
	scanned_on: string;
	scanned_at: string;
	visits: number;
	name: string;
	handle: string | null;
	photo_url: string | null;
	favourite_anime: string | null;
	rank: Database['public']['Enums']['member_rank'];
	is_banned: boolean | null;
	banned_since: string | null;
};

// The event "Kaart scannen" counts for: a con or a meetup, and the day it counts for, in the Netherlands
// ('2027-01-30'); after midnight that is still the day of a con that is not closed yet.
export type BadgeScanEvent = {
	id: number;
	name: string;
	kind: 'con' | 'meetup';
	day: string;
};

// What "Kaart scannen" works with: the event it counts for today (none when no published con or meetup is on today),
// whether the viewer may scan there, and the event's scans, newest first.
export type BadgeScan = {
	event?: BadgeScanEvent;
	canScan: boolean;
	scans: EventScan[];
};

const isRefused = (error: unknown): boolean => (error as Partial<PostgrestError>).code === '42501';

// The published con with a day that is on now or the published meetup on today, and its scans: the event in the address, or
// opened from Apps the first con of today, else the meetup of today that starts first. event_scans() refuses (42501)
// whoever may not scan there, which the page says as such.
const loadBadgeScan = async (eventId: number | undefined): Promise<BadgeScan> => {
	const supabase = getSupabase();
	const today = getDutchDay(new Date());
	const yesterday = new Date(Date.parse(today) - MILLISECONDS_PER_DAY).toISOString().slice(0, 10);
	const tomorrow = getNextDay(today);
	// Midnight in the Netherlands at the start of today and of tomorrow.
	const todayStart = parseDutchDateTime(today).toISOString();
	const tomorrowStart = parseDutchDateTime(tomorrow).toISOString();
	const conDaysQuery = supabase
		.from('con_edition_days')
		.select('day, opens_at, closes_at, event:events!inner (id, name)')
		.in('day', [yesterday, today])
		.eq('event.kind', 'con')
		.eq('event.status', 'published');
	// A meetup is on from the day it starts to the day it ends, in the Netherlands, as can_scan() says: it starts before
	// tomorrow, and its end (or, without one, its start) is not before today.
	const meetupsQuery = supabase
		.from('events')
		.select('id, name')
		.eq('kind', 'meetup')
		.eq('status', 'published')
		.lt('starts_at', tomorrowStart)
		.or(`ends_at.gte.${todayStart},starts_at.gte.${todayStart}`);
	const [{ data: conDays }, { data: meetups }] = await Promise.all([
		(eventId ? conDaysQuery.eq('event_id', eventId) : conDaysQuery).order('event_id').order('day').throwOnError(),
		(eventId ? meetupsQuery.eq('id', eventId) : meetupsQuery).order('starts_at').limit(1).throwOnError(),
	]);
	// Yesterday's day is still on until it closes in the night, as can_scan() says.
	const conDay = findConDayOn(conDays.map((row) => ({
		day: row.day,
		opensAt: row.opens_at.slice(0, 5),
		closesAt: row.closes_at.slice(0, 5),
		event: row.event,
	})), new Date());
	const found = conDay?.event ?? meetups[0];

	if (!found) {
		return {
			canScan: false,
			scans: [],
		};
	}

	const event: BadgeScanEvent = {
		id: found.id,
		name: found.name,
		// Each query asks for one kind; a con of today comes first.
		kind: conDay ? 'con' : 'meetup',
		day: conDay?.day ?? today,
	};

	try {
		const { data: scans } = await supabase.rpc('event_scans', { target_event: event.id }, { get: true }).throwOnError();

		return {
			event,
			canScan: true,
			scans: scans as EventScan[],
		};
	} catch (error) {
		if (!isRefused(error)) {
			throw error;
		}

		return {
			event,
			canScan: false,
			scans: [],
		};
	}
};

// The scanner's event of today and its scans: the address's event (?id=) or, opened from Apps, the con or meetup of
// today.
export const badgeScanQuery = (eventId: number | undefined) => queryOptions({
	queryKey: ['events', 'badge-scan', eventId ?? 'today'],
	queryFn: () => loadBadgeScan(eventId),
});

// What was scanned at the stand today: every card, and the cards that were never scanned before.
export type TodayScans = {
	// Every card scanned today.
	scanned: number;
	// The cards scanned today that were never scanned before.
	firstTime: number;
};

// head: true only counts, without reading the rows.
const loadTodayScans = async (dayId: number): Promise<TodayScans> => {
	const supabase = getSupabase();
	const countScans = () => supabase.from('scans').select('id', {
		count: 'exact',
		head: true,
	}).eq('day_id', dayId);
	const [scanned, firstTime] = await Promise.all([
		countScans().throwOnError(),
		countScans().eq('is_first_visit', true).throwOnError(),
	]);

	return {
		scanned: scanned.count ?? 0,
		firstTime: firstTime.count ?? 0,
	};
};

// How many cards were scanned on a con day and how many of them for the first time, for the event team's numbers on
// "Start" on that day.
export const todayScansQuery = (dayId: number) => queryOptions({
	queryKey: ['events', 'day-scans', dayId],
	queryFn: () => loadTodayScans(dayId),
});

// Who a scan counts, at which event: the visitor whose card's code was read, or one found by name.
export type ScanVisitor = { eventId: number } & ({ card: string } | { memberId: number });

// What a scan remembers from the moment it was made: whether the browser was offline, so its answer comes later.
type ScanMoment = {
	isQueued: boolean;
};

// The key of every scan, so the scans that wait for the internet can be found.
const SCAN_MUTATION_KEY = ['events', 'scan'];

// scan_member_card raises P0002 (no_data_found) for a card it does not know, such as one that was renewed.
export const isUnknownCard = (error: unknown): boolean => (error as Partial<PostgrestError>).code === 'P0002';

const scanVisitor = async (visitor: ScanVisitor): Promise<ScanResult> => {
	const supabase = getSupabase();
	const { data } = 'card' in visitor
		? await supabase.rpc('scan_member_card', {
			target_event: visitor.eventId,
			card: visitor.card,
		}).throwOnError()
		: await supabase.rpc('scan_member', {
			target_event: visitor.eventId,
			target_member: visitor.memberId,
		}).throwOnError();

	return data as ScanResult;
};

// Counts a visitor at a con or a meetup. Without internet TanStack Query pauses the save and sends it as soon as the
// browser is online again. A counted visitor goes straight into that event's list in the scanner (setQueriesData), so a
// busy stand does not load the event's scans again for every card; the numbers of the con day on "Start" load again
// when it opens. A scan made offline that is refused once it is sent (an unknown card, a day that has ended) says so in
// a toast, also when the scanner was closed in between.
export const useScanVisitor = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationKey: SCAN_MUTATION_KEY,
		mutationFn: scanVisitor,
		onMutate: (): ScanMoment => ({ isQueued: !onlineManager.isOnline() }),
		onSuccess: (result, visitor) => {
			if (result.is_counted) {
				const scan: EventScan = {
					member_id: result.member_id,
					scanned_on: result.scanned_on,
					scanned_at: result.scanned_at,
					name: result.name,
					handle: result.handle,
					photo_url: result.photo_url,
				};

				queryClient.setQueriesData<BadgeScan>({ queryKey: ['events', 'badge-scan'] }, (scanner) => (scanner?.event?.id === visitor.eventId
					? {
						...scanner,
						scans: [scan, ...scanner.scans],
					}
					: scanner));
			}

			queryClient.invalidateQueries({ queryKey: ['events', 'day-scans'] });
		},
		onError: (error, _visitor, moment) => {
			if (moment?.isQueued) {
				notify({
					title: isUnknownCard(error)
						? 'Een kaart die zonder internet werd gescand, kennen we niet.'
						: 'Een scan van zonder internet telde niet mee.',
					type: 'error',
				});
			}
		},
	});
};

// The scans that wait for the internet, each as the object the scan was made with, so the scanner counts them and can
// tell whether the one it shows is still waiting.
export const useWaitingScans = () => useMutationState({
	filters: {
		mutationKey: SCAN_MUTATION_KEY,
		predicate: (mutation) => mutation.state.isPaused,
	},
	select: (mutation) => mutation.state.variables as ScanVisitor,
});

// Takes back a scan that waits for the internet ("Ongedaan" while offline), found by the object it was made with: its
// paused save leaves TanStack Query's list of saves, so it is never sent once the internet is back.
export const useDropWaitingScan = () => {
	const queryClient = useQueryClient();

	return (visitor: ScanVisitor) => {
		const saves = queryClient.getMutationCache();
		const waitingScan = saves.find({
			mutationKey: SCAN_MUTATION_KEY,
			predicate: (mutation) => mutation.state.isPaused && mutation.state.variables === visitor,
		});

		if (waitingScan) {
			saves.remove(waitingScan);
		}
	};
};

// Takes back a visit counted today ("Ongedaan" in "Kaart scannen"): undo_visit() removes the scan for whoever may scan
// at the event, so the visit counts nowhere and the card counts again when it is scanned. The scanner's list and the
// numbers of the con day on "Start" load again.
export const useUndoVisit = () => useSave({
	save: ({ eventId, memberId }: { eventId: number; memberId: number }) => getSupabase().rpc('undo_visit', {
		target_event: eventId,
		target_member: memberId,
	}).throwOnError(),
	failure: 'Ongedaan maken lukte niet. Probeer het opnieuw.',
	refresh: [['events', 'badge-scan'], ['events', 'day-scans']],
});
