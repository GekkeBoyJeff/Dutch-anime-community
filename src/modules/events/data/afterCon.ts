// "Na afloop" of a con: its scans, the con before it to compare with, its costs, its survey and the treasurer's name.
// The event team reads every con's scans and the costs of events (RLS).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { loadEventCosts, loadPreviousEvent } from '@/modules/events/data/eventCosts';
import type { LoadedEventCosts } from '@/modules/events/data/eventCosts';
import type { EventRow } from '@/modules/events/data/events';
import { isSurveyOpen } from '@/modules/surveys/lib/surveyStatus';
import type { Database, Tables } from '@/types/database.types';

// The numbers of a con once they have loaded, as "Na afloop" draws them.
export type LoadedAfterCon = {
	scanned: number;
	firstVisits: number;
	perHour: Database['public']['Functions']['scans_per_hour']['Returns'];
	// The con before this one, and how many people were scanned there.
	previous?: {
		name: string;
		scanned: number;
	};
	costs: LoadedEventCosts;
	survey?: Tables<'surveys'>;
	isSurveyOpen: boolean;
	treasurer?: string;
};

const loadAfterCon = async (event: EventRow): Promise<LoadedAfterCon> => {
	const supabase = getSupabase();
	const [scansResult, perHourResult, previousEvent, surveyResult, treasurerResult, costs] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', event.id).throwOnError(),
		supabase.rpc('scans_per_hour', { target_event: event.id }, { get: true }).throwOnError(),
		loadPreviousEvent(event),
		supabase.from('surveys').select('*').eq('event_id', event.id).maybeSingle().throwOnError(),
		supabase.rpc('treasurer_name', undefined, { get: true }).throwOnError(),
		loadEventCosts(event.id),
	]);

	let previous: LoadedAfterCon['previous'];

	if (previousEvent) {
		const { count } = await supabase
			.from('scans')
			.select('id', {
				count: 'exact',
				head: true,
			})
			.eq('event_id', previousEvent.id)
			.throwOnError();

		previous = {
			name: previousEvent.name,
			scanned: count ?? 0,
		};
	}

	const scans = scansResult.data;

	return {
		scanned: scans.length,
		firstVisits: scans.filter((scan) => scan.is_first_visit).length,
		perHour: perHourResult.data,
		previous,
		costs,
		survey: surveyResult.data ?? undefined,
		isSurveyOpen: surveyResult.data ? isSurveyOpen(surveyResult.data) : false,
		treasurer: treasurerResult.data ?? undefined,
	};
};

// What "Na afloop" counts: the cards scanned and the con before it to compare with, the first visits, the scans per
// hour in Dutch time (scans_per_hour()), its costs, its survey with whether it takes answers as it was when this
// loaded, and the treasurer's first name, for who handles the open claims. The tab loads it beside the con the page
// loads, so a failure shows a retry in the tab only; a sent survey or a saved cost loads it again under 'events'.
// eslint-disable-next-line @tanstack/query/exhaustive-deps -- the key names the event; a save that changes it loads 'events' again
export const afterConQuery = (event: EventRow) => queryOptions({
	queryKey: ['events', event.id, 'after-con'],
	queryFn: () => loadAfterCon(event),
});
