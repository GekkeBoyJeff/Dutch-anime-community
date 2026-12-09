// What: loads how many cards were scanned today at a con, as a query; null when today is not one of the con's days or
// the viewer is not on its staff.
// Why: "Kaart scannen" scans only on a con day, for the con's staff, and shows today's count above the camera. The con
// comes from conventionQuery, which "Meenemen" and "Mijn blokken" share, so it loads once for all of them.
// Use: const scanCount = useQuery(scanCountQuery(eventId, own.id));

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getDutchDay } from '@/lib/formatDates';
import { conventionQuery } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';

const loadScanCount = async (eventId: number, ownMemberId: number, client: QueryClient): Promise<number | null> => {
	const convention = await client.fetchQuery(conventionQuery(eventId, ownMemberId));
	const today = getDutchDay(new Date());
	const day = convention?.days.find((item) => item.day === today);

	if (!convention || !day || convention.ownStaffId === undefined) {
		return null;
	}

	const { count, error } = await getSupabase()
		.from('scans')
		.select('id', {
			count: 'exact',
			head: true,
		})
		.eq('day_id', day.id);

	if (error) {
		throw error;
	}

	return count ?? 0;
};

// Today's count at one con under the key ['events', eventId, 'scan-count']; a scan puts its new count here
// (useScanCard).
export const scanCountQuery = (eventId: number, ownMemberId: number) => queryOptions({
	queryKey: ['events', eventId, 'scan-count'],
	queryFn: ({ client }) => loadScanCount(eventId, ownMemberId, client),
});
