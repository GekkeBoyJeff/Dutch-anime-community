// What: loads the survey after a con with its numbers, as a query: its questions, how many answered each choice, the
// first open answers and how many people were scanned at the con; null while no survey about the con was sent.
// Why: the con's own "Enquête" page shows them. The numbers and the answers come for anyone with access to "Inhoud"
// (survey_results and RLS); names never come here.
// Use: const survey = useQuery(conSurveyQuery(eventId));

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { isSurveyOpen } from '@/lib/surveyStatus';
import type { Database } from '@/types/database.types';

type Survey = Database['public']['Tables']['surveys']['Row'];
export type SurveyQuestion = Database['public']['Tables']['survey_questions']['Row'];

// The numbers survey_results() gives: how many answered, and per question how many answered it and picked each choice.
type Results = {
	responses: number;
	questions: {
		id: number;
		answered: number;
		counts: number[];
	}[];
};

// Everything the page shows.
type ConSurveyResults = {
	survey: Survey;
	// Whether it takes answers now, as it was when the page loaded.
	isOpen: boolean;
	questions: SurveyQuestion[];
	results: Results;
	// The first open answers per open question.
	firstAnswers: Map<number, string[]>;
	// How many different members were scanned at the con: who the survey was for.
	scannedPeople: number;
};

// How many open answers a card shows before "Alle 34".
const OPEN_ANSWERS_SHOWN = 3;

// A survey that is still a draft was not sent, so it counts as no survey.
const loadConSurvey = async (eventId: number): Promise<ConSurveyResults | null> => {
	const supabase = getSupabase();
	const [surveyResult, scansResult] = await Promise.all([
		supabase.from('surveys').select('*').eq('event_id', eventId).maybeSingle(),
		supabase.from('scans').select('member_id').eq('event_id', eventId),
	]);

	if (surveyResult.error) {
		throw surveyResult.error;
	}

	if (scansResult.error) {
		throw scansResult.error;
	}

	const survey = surveyResult.data;

	if (!survey || survey.status === 'draft') {
		return null;
	}

	const [questionsResult, resultsResult] = await Promise.all([
		supabase.from('survey_questions').select('*').eq('survey_id', survey.id).order('position').order('id'),
		supabase.rpc('survey_results', { target_survey: survey.id }),
	]);

	if (questionsResult.error) {
		throw questionsResult.error;
	}

	if (resultsResult.error) {
		throw resultsResult.error;
	}

	const firstAnswers = new Map<number, string[]>();

	for (const question of questionsResult.data.filter((each) => each.kind === 'open')) {
		const answers = await supabase
			.from('survey_answers')
			.select('text_answer')
			.eq('question_id', question.id)
			.limit(OPEN_ANSWERS_SHOWN);

		if (answers.error) {
			throw answers.error;
		}

		firstAnswers.set(question.id, answers.data.map((answer) => answer.text_answer ?? ''));
	}

	return {
		survey,
		isOpen: isSurveyOpen(survey),
		questions: questionsResult.data,
		results: resultsResult.data as Results,
		firstAnswers,
		scannedPeople: new Set(scansResult.data.map((scan) => scan.member_id)).size,
	};
};

// The survey under ['events', eventId, 'survey'], so sending it from "Na afloop", which loads the events again, loads it
// too.
export const conSurveyQuery = (eventId: number) => queryOptions({
	queryKey: ['events', eventId, 'survey'],
	queryFn: () => loadConSurvey(eventId),
});
