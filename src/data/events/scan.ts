// Scanning member cards at the stand of a con: today's count above the camera, the numbers of a con day on "Start", and
// a scan. Only the con's staff scans, on a con day (scan_member_card() checks it); the con's staff and the event team
// may read its scans (RLS).

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { conventionQuery } from '@/data/events/convention';
import { getSupabase } from '@/data/supabase';
import { getDutchDay } from '@/lib/formatDates';
import { notify } from '@/lib/notify';
import type { TodayScans } from '@/materials/dashboard/start/ConDay/ConDay';
import type { Database } from '@/types/database.types';

const loadScanCount = async (eventId: number, ownMemberId: number, client: QueryClient): Promise<number | null> => {
	const convention = await client.query(conventionQuery(eventId, ownMemberId));
	const today = getDutchDay(new Date());
	const day = convention?.days.find((item) => item.day === today);

	if (!convention || !day || convention.ownStaffId === undefined) {
		return null;
	}

	const { count } = await getSupabase()
		.from('scans')
		.select('id', {
			count: 'exact',
			head: true,
		})
		.eq('day_id', day.id)
		.throwOnError();

	return count ?? 0;
};

// How many cards were scanned today at a con, shown above the camera; null when today is not one of the con's days or
// the viewer is not on its staff. A scan puts its new count here (useScanCard).
export const scanCountQuery = (eventId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', eventId, 'scan-count'],
	queryFn: ({ client }) => loadScanCount(eventId, ownMemberId, client),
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

// What a scan gives back: whose card it is, whether this visit counted, and how many were scanned today.
export type ScanResult = Database['public']['Functions']['scan_member_card']['Returns'][number];

// Scans the card whose QR holds `card` at the con of `eventId`.
const scanCard = async (eventId: number, card: string): Promise<ScanResult> => {
	const { data } = await getSupabase().rpc('scan_member_card', {
		target_event: eventId,
		card,
	}).throwOnError();

	const [result] = data;

	if (!result) {
		throw new Error('scan_member_card gave back no card.');
	}

	return result;
};

// Scans a member's card: "Kaart scannen" only reads the QR code, and scan_member_card() counts one visit per con day.
// Its answer carries today's new count, which goes into the cache, so the con does not load again for every card at a
// busy stand.
export const useScanCard = (eventId: number, ownMemberId: number) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (card: string) => scanCard(eventId, card),
		onSuccess: (result) => {
			queryClient.setQueryData(scanCountQuery(eventId, ownMemberId).queryKey, result.scanned_today);
			// The numbers of the con day on "Start" count this scan too: an open Start loads them at once, a closed one when it
			// opens.
			queryClient.invalidateQueries({ queryKey: ['events', 'day-scans'] });
		},
		// scan_member_card raises P0002 (no_data_found) for a card it does not know, such as one that was renewed.
		onError: (error) => notify({
			title: 'code' in error && error.code === 'P0002'
				? 'Deze kaart kennen we niet. Misschien is hij vernieuwd.'
				: 'Scannen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
