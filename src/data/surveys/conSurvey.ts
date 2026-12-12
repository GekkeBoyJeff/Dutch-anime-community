// The survey after a con: making it from "Na afloop" and loading it into the dialog that sends it (with useSendSurvey,
// as every survey is sent), and its numbers on the con's "Enquête" page. Making needs edit access to "Inhoud"
// (create_con_survey()); the numbers come for anyone with access to "Inhoud" (survey_results() and RLS on
// survey_answers), and the page shows them without names.

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { loadQuestionResults, loadSurveyNumbers, selectQuestions } from '@/data/surveys/surveys';
import type { SurveyNumbers } from '@/data/surveys/surveys';
import { useSave } from '@/data/useSave';
import { isSurveyOpen } from '@/lib/surveys/surveyStatus';
import type { SurveyQuestionResult } from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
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

	const [questionsResult, numbers] = await Promise.all([
		selectQuestions(survey.id),
		loadSurveyNumbers(survey.id),
	]);

	return {
		survey,
		isOpen: isSurveyOpen(survey),
		results: await loadQuestionResults(questionsResult.data, numbers),
		numbers,
		// A scan that lost its member (two years old, or of a forgotten member) is nobody in particular.
		scannedPeople: new Set(scansResult.data.flatMap((scan) => (scan.member_id === null ? [] : [scan.member_id]))).size,
	};
};

// The survey after a con, for its own "Enquête" page: whether it takes answers as it was when this loaded, how many
// answered, every question with how many picked each choice or its first answers, and how many different members were
// scanned (who the survey was for); null while no survey about the con was sent. Sending it from "Na afloop" loads it
// again under 'surveys'.
export const conSurveyQuery = (eventId: number) => queryOptions({
	queryKey: ['surveys', 'con', eventId],
	queryFn: () => loadConSurvey(eventId),
});

// The survey for the dialog, with the number of its questions.
export type SurveyToSend = {
	survey: Tables<'surveys'>;
	questionCount: number;
};

// The survey "Enquête versturen" opens with, loaded by the click on "Een enquête?" right after it was made, so the
// dialog does not change while it is open.
export const loadSurveyToSend = async (surveyId: number): Promise<SurveyToSend> => {
	const supabase = getSupabase();
	const [surveyResult, questionsResult] = await Promise.all([
		supabase.from('surveys').select('*').eq('id', surveyId).single().throwOnError(),
		supabase.from('survey_questions').select('id', {
			count: 'exact',
			head: true,
		}).eq('survey_id', surveyId).throwOnError(),
	]);

	return {
		survey: surveyResult.data,
		questionCount: questionsResult.count ?? 0,
	};
};

const createConSurvey = async (eventId: number): Promise<number> => {
	const { data } = await getSupabase().rpc('create_con_survey', { target_event: eventId }).throwOnError();

	return data;
};

// Makes the survey of a con from its template: "Een enquête?" on "Na afloop". It returns the new survey's id; the page
// then loads it into the send dialog. The new draft also shows in "Inhoud › Enquêtes", so that list loads again.
export const useCreateConSurvey = () => useSave({
	save: createConSurvey,
	failure: 'De enquête is niet gemaakt. Probeer het opnieuw.',
	refresh: [['surveys']],
});
