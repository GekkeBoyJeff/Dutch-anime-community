// Scanning member cards at the stand of a con ("Kaart scannen"): the con the scanner counts for today with its scans,
// counting a visitor (by the code on their card, or found by name), and the numbers of a con day on "Start". Whoever
// may use Apps, and the con's own staff, scan on a day of the con, and a visitor counts once per con: the database
// decides both (can_scan(), count_visit()). The con's staff and the event team read the scans table itself (RLS); the
// scanner reads them through con_scans(), with names.

import type { PostgrestError } from '@supabase/supabase-js';
import { onlineManager, queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { getDutchDay } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import type { TodayScans } from '@/materials/dashboard/start/ConDay/ConDay';
import type { Database } from '@/types/database.types';

// One scan of the con as the scanner lists it: the visitor, the day and the moment they were counted. Written out
// because the generated type of a function's columns says none can be empty, and a visitor's handle and card photo
// can be.
export type ConScan = {
	member_id: number;
	day_id: number;
	scanned_at: string;
	name: string;
	handle: string | null;
	photo_url: string | null;
};

// What a scan answers: whether it counted now, the visitor, when and on which day they were counted at this con, and
// what the scanner shows about them. Whether the visitor is banned and their favourite anime come only with a scanned
// card (count_visit() leaves them empty for a visitor counted by name). The generated type of card_scan makes every
// field nullable, as it does for any composite type; count_visit() always fills the others, so the answer is read in
// this shape.
export type ScanResult = {
	is_counted: boolean;
	member_id: number;
	day_id: number;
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

// What "Kaart scannen" works with: the con it counts for today with that day (none when no published con has a day
// today), whether the viewer may scan there, and the con's scans, newest first.
export type BadgeScan = {
	event?: {
		id: number;
		name: string;
		dayId: number;
	};
	canScan: boolean;
	scans: ConScan[];
};

const isRefused = (error: unknown): boolean => (error as Partial<PostgrestError>).code === '42501';

// The published con with a day today (the one in the address, else the first), and its scans. con_scans() refuses
// (42501) whoever may not scan there, which the page says as such.
const loadBadgeScan = async (eventId: number | undefined): Promise<BadgeScan> => {
	const supabase = getSupabase();
	const daysQuery = supabase
		.from('con_edition_days')
		.select('id, event_id, event:events!inner (name)')
		.eq('day', getDutchDay(new Date()))
		.eq('event.kind', 'con')
		.eq('event.status', 'published');
	const { data: days } = await (eventId ? daysQuery.eq('event_id', eventId) : daysQuery)
		.order('event_id')
		.limit(1)
		.throwOnError();
	const today = days[0];

	if (!today) {
		return {
			canScan: false,
			scans: [],
		};
	}

	const event = {
		id: today.event_id,
		name: today.event.name,
		dayId: today.id,
	};

	try {
		const { data: scans } = await supabase.rpc('con_scans', { target_event: today.event_id }).throwOnError();

		return {
			event,
			canScan: true,
			scans: scans as ConScan[],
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

// The scanner's con of today and its scans: the address's con (?id=) or, opened from Apps, the con of today.
export const badgeScanQuery = (eventId: number | undefined) => queryOptions({
	queryKey: ['events', 'badge-scan', eventId ?? 'today'],
	queryFn: () => loadBadgeScan(eventId),
});

// head: true only counts, without reading the rows.
const loadTodayScans = async (dayId: number, ownMemberId: number): Promise<TodayScans> => {
	const supabase = getSupabase();
	const countScans = () => supabase.from('scans').select('id', {
		count: 'exact',
		head: true,
	}).eq('day_id', dayId);
	const [scanned, firstTime, scannedByMe, firstTimeByMe] = await Promise.all([
		countScans().throwOnError(),
		countScans().eq('is_first_visit', true).throwOnError(),
		countScans().eq('scanned_by', ownMemberId).throwOnError(),
		countScans().eq('scanned_by', ownMemberId).eq('is_first_visit', true).throwOnError(),
	]);

	return {
		scanned: scanned.count ?? 0,
		firstTime: firstTime.count ?? 0,
		scannedByMe: scannedByMe.count ?? 0,
		firstTimeByMe: firstTimeByMe.count ?? 0,
	};
};

// How many cards were scanned on a con day and how many of them for the first time, in all and by the member themselves
// (scanned_by), for the hero and "Jij vandaag" on "Start" on that day.
export const todayScansQuery = (dayId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', 'day-scans', dayId],
	queryFn: () => loadTodayScans(dayId, ownMemberId),
});

// Who a scan counts, at which con: the visitor whose card's code was read, or one found by name.
export type ScanVisitor = { eventId: number } & ({ card: string } | { memberId: number });

// What a scan remembers from the moment it was made: whether the browser was offline, so its answer comes later.
type ScanMoment = {
	isQueued: boolean;
};

// The key of every scan, so the page can count the scans that wait for the internet.
export const SCAN_MUTATION_KEY = ['events', 'scan'];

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

// Counts a visitor at a con. Without internet TanStack Query pauses the save and sends it as soon as the browser is
// online again. A counted visitor goes straight into that con's list in the scanner (setQueriesData), so a busy stand
// does not load the con's scans again for every card; the numbers of the con day on "Start" load again when it opens.
// A scan made offline that is refused once it is sent (an unknown card, a con day that has ended) says so in a toast,
// also when the scanner was closed in between.
export const useScanVisitor = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationKey: SCAN_MUTATION_KEY,
		mutationFn: scanVisitor,
		onMutate: (): ScanMoment => ({ isQueued: !onlineManager.isOnline() }),
		onSuccess: (result, visitor) => {
			if (result.is_counted) {
				const scan: ConScan = {
					member_id: result.member_id,
					day_id: result.day_id,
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
