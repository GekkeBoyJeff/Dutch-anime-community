// What: loads a survey and how many questions it has, for "Enquête versturen".
// Why: "Een enquête?" on a con's "Na afloop" makes the survey (useCreateConSurvey), then opens the dialog with it; the
// click loads it, so the dialog does not change while it is open.
// Use: setSurveyInDialog(await loadSurveyToSend(surveyId));

import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database.types';

type Survey = Database['public']['Tables']['surveys']['Row'];

// The survey for the dialog, with the number of its questions.
export type SurveyToSend = {
	survey: Survey;
	questionCount: number;
};

export const loadSurveyToSend = async (surveyId: number): Promise<SurveyToSend> => {
	const supabase = getSupabase();
	const [surveyResult, questionsResult] = await Promise.all([
		supabase.from('surveys').select('*').eq('id', surveyId).single(),
		supabase.from('survey_questions').select('id', {
			count: 'exact',
			head: true,
		}).eq('survey_id', surveyId),
	]);

	if (surveyResult.error) {
		throw surveyResult.error;
	}

	if (questionsResult.error) {
		throw questionsResult.error;
	}

	return {
		survey: surveyResult.data,
		questionCount: questionsResult.count ?? 0,
	};
};
