// The survey after a con: what "Nieuwe enquête" opens with on its "Na afloop" (making and sending it go as for every
// survey, with useCreateSurvey and useSendSurvey), and its numbers on the con's "Enquête" page. Making it needs edit
// access to "Inhoud" (RLS on surveys); the numbers and the open answers come for anyone with access to "Inhoud"
// (survey_results() and survey_open_answers()), and the page shows them without names.

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { EventRow } from '@/modules/events/data/events';
import type { SurveyQuestionResult } from '@/modules/surveys/components/SurveyResultCard/SurveyResultCard';
import { loadQuestionResults, loadSurveyNumbers, surveysQuery } from '@/modules/surveys/data/surveys';
import type { LoadedSurvey, SurveyNumbers } from '@/modules/surveys/data/surveys';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';
import { isSurveyOpen } from '@/modules/surveys/lib/surveyStatus';
import type { Tables } from '@/types/database.types';

// What a con's "Enquête" page loads: the sent survey, every question with its numbers, the survey's numbers, and who
// it was for.
export type LoadedConSurvey = {
	survey: Tables<'surveys'>;
	// Whether it takes answers, as it was when this loaded.
	isOpen: boolean;
	results: SurveyQuestionResult[];
	numbers: SurveyNumbers;
	// How many different members were scanned at the con: who the survey was for.
	scannedPeople: number;
};

// A survey that is still a draft was not sent, so it counts as no survey.
const loadConSurvey = async (eventId: number): Promise<LoadedConSurvey | null> => {
	const supabase = getSupabase();
	const [surveyResult, scansResult] = await Promise.all([
		supabase.from('surveys').select('*').eq('event_id', eventId).maybeSingle().throwOnError(),
		supabase.from('scans').select('member_id').eq('event_id', eventId).throwOnError(),
	]);

	const survey = surveyResult.data;

	if (!survey || survey.status === 'draft') {
		return null;
	}

	const numbers = await loadSurveyNumbers(survey.id);
	const resultPages = await loadQuestionResults(survey.id, survey.pages as StoredSurveyPage[], numbers);

	return {
		survey,
		isOpen: isSurveyOpen(survey),
		// The con's page shows the questions as one list of cards, without the pages.
		results: resultPages.flatMap((resultPage) => resultPage.results),
		numbers,
		// A scan that lost its member (two years old, or of a forgotten member) is nobody in particular.
		scannedPeople: new Set(scansResult.data.flatMap((scan) => (scan.member_id === null ? [] : [scan.member_id]))).size,
	};
};

// The survey after a con, for its own "Enquête" page: whether it takes answers as it was when this loaded, how many
// answered, every question with how many picked each choice or its first answers, and how many different members were
// scanned (who the survey was for); null while no survey about the con was sent. Sending it loads it again under
// 'surveys'.
export const conSurveyQuery = (eventId: number) => queryOptions({
	queryKey: ['surveys', 'con', eventId],
	queryFn: () => loadConSurvey(eventId),
});

// What "Nieuwe enquête" opens with on a con's "Na afloop": every survey to copy, and the one about the latest edition
// of the same convention before this con, chosen already; none when the con has no convention or those editions had no
// survey.
export type NewConSurvey = {
	items: LoadedSurvey[];
	chosenId?: number;
};

// Loaded by the click on "Een enquête?", so the dialog does not change while it is open. The surveys are the list of
// "Inhoud › Enquêtes", from the cache when it is fresh.
export const loadNewConSurvey = async (client: QueryClient, event: EventRow, conventionId: number | null): Promise<NewConSurvey> => {
	const items = await client.query(surveysQuery());

	if (conventionId === null) {
		return { items };
	}

	const { data } = await getSupabase()
		.from('surveys')
		.select('id, events!inner (starts_at, con_editions!inner (convention_id))')
		.eq('events.con_editions.convention_id', conventionId)
		.lt('events.starts_at', event.starts_at)
		.throwOnError();
	const newestFirst = data.toSorted((first, second) => (second.events.starts_at ?? '').localeCompare(first.events.starts_at ?? ''));

	return {
		items,
		chosenId: newestFirst[0]?.id,
	};
};
