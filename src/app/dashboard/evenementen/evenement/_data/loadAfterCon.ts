// What: loads what "Na afloop" of a con counts, as a query: the cards scanned and the con before it to compare with,
// the cards scanned for the first time, the scans per hour, its costs, its survey and the treasurer's name.
// Why: the tab loads itself, beside the con the page loads, so a failure shows a retry in the tab and leaves the rest of
// the page. The event team reads every con's scans and the costs of events (RLS); scans_per_hour groups the scans per
// hour in Dutch time.
// Use: const numbers = useQuery(afterConQuery(convention.loaded.event));

import { queryOptions } from '@tanstack/react-query';

import type { EventRow } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import { isSurveyOpen } from '@/lib/surveyStatus';
import type { Database } from '@/types/database.types';

import { loadEventCosts, loadPreviousEvent } from './loadEventCosts';
import type { EventCosts } from './loadEventCosts';

type Survey = Database['public']['Tables']['surveys']['Row'];

// What "Na afloop" counts: the scans of this con and the con before it, its costs, its survey and who handles claims.
type AfterConNumbers = {
	scanned: number;
	firstVisits: number;
	perHour: { day: string; hour: number; scans: number }[];
	previous?: {
		name: string;
		scanned: number;
	};
	costs: EventCosts;
	survey?: Survey;
	// Whether the survey takes answers now, as it was when the numbers were loaded.
	isSurveyOpen: boolean;
	// The treasurer's first name, for "2 open bij Eva".
	treasurer?: string;
};

const loadAfterCon = async (event: EventRow): Promise<AfterConNumbers> => {
	const supabase = getSupabase();
	const [scansResult, perHourResult, previousEvent, surveyResult, treasurerResult, costs] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', event.id),
		supabase.rpc('scans_per_hour', { target_event: event.id }),
		loadPreviousEvent(event),
		supabase.from('surveys').select('*').eq('event_id', event.id).maybeSingle(),
		supabase.rpc('treasurer_name'),
		loadEventCosts(event.id),
	]);

	for (const result of [scansResult, perHourResult, surveyResult, treasurerResult]) {
		if (result.error) {
			throw result.error;
		}
	}

	let previous: AfterConNumbers['previous'];

	if (previousEvent) {
		const { count, error } = await supabase
			.from('scans')
			.select('id', {
				count: 'exact',
				head: true,
			})
			.eq('event_id', previousEvent.id);

		if (error) {
			throw error;
		}

		previous = {
			name: previousEvent.name,
			scanned: count ?? 0,
		};
	}

	const scans = scansResult.data ?? [];

	return {
		scanned: scans.length,
		firstVisits: scans.filter((scan) => scan.is_first_visit).length,
		perHour: perHourResult.data ?? [],
		previous,
		costs,
		survey: surveyResult.data ?? undefined,
		isSurveyOpen: surveyResult.data ? isSurveyOpen(surveyResult.data) : false,
		treasurer: treasurerResult.data ?? undefined,
	};
};

// The numbers under ['events', eventId, 'after-con'], so a sent survey or a saved cost, which load the events again,
// load them too.
export const afterConQuery = (event: EventRow) => queryOptions({
	queryKey: ['events', event.id, 'after-con'],
	queryFn: () => loadAfterCon(event),
});
