// What: scans a member's card at a con through scan_member_card(), which counts one visit per con day and gives back
// the card as the sheet shows it, with today's new count; that count goes into the cache of scanCountQuery. A toast
// says when the scan failed.
// Why: "Kaart scannen" only reads the QR code; the database decides what a scan counts. The answer carries the new
// count, so the con is not loaded again for every card scanned at a busy stand.
// Use: const { mutateAsync: scanCard } = useScanCard(eventId, own.id); const result = await scanCard(card);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

import { scanCountQuery } from './loadScanCount';

// What a scan gives back: whose card it is, whether this visit counted, and how many were scanned today.
export type ScanResult = Database['public']['Functions']['scan_member_card']['Returns'][number];

// Scans the card whose QR holds `card` at the con of `eventId`.
const scanCard = async (eventId: number, card: string): Promise<ScanResult> => {
	const { data, error } = await getSupabase().rpc('scan_member_card', {
		target_event: eventId,
		card,
	});

	if (error) {
		throw error;
	}

	const [result] = data;

	if (!result) {
		throw new Error('scan_member_card gave back no card.');
	}

	return result;
};

export const useScanCard = (eventId: number, ownMemberId: number) => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (card: string) => scanCard(eventId, card),
		onSuccess: (result) => {
			queryClient.setQueryData(scanCountQuery(eventId, ownMemberId).queryKey, result.scanned_today);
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
