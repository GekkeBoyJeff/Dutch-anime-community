// "Na afloop" of a con: its numbers, its survey, and making and sending that survey. The event team reads every con's
// scans and the costs of events (RLS), and makes and sends the survey through create_con_survey() and send_survey();
// its numbers come for anyone with access to "Inhoud" (survey_results() and RLS), and never with names.

import { queryOptions } from '@tanstack/react-query';

import type { EventRow } from '@/data/events/events';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { isSurveyOpen } from '@/lib/surveys/surveyStatus';
import type { Enums, Tables } from '@/types/database.types';

import { loadEventCosts, loadPreviousEvent } from './eventCosts';

const loadAfterCon = async (event: EventRow) => {
	const supabase = getSupabase();
	const [scansResult, perHourResult, previousEvent, surveyResult, treasurerResult, costs] = await Promise.all([
		supabase.from('scans').select('is_first_visit').eq('event_id', event.id).throwOnError(),
		supabase.rpc('scans_per_hour', { target_event: event.id }).throwOnError(),
		loadPreviousEvent(event),
		supabase.from('surveys').select('*').eq('event_id', event.id).maybeSingle().throwOnError(),
		supabase.rpc('treasurer_name').throwOnError(),
		loadEventCosts(event.id),
	]);

	let previous: {
		name: string;
		scanned: number;
	} | undefined;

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

// What "Na afloop" counts: the cards scanned and the con before it to compare with, the first visits, the scans per hour
// in Dutch time (scans_per_hour()), its costs, its survey with whether it takes answers as it was when this loaded, and
// the treasurer's first name, for who handles the open claims. The tab loads it beside the con the
// page loads, so a failure shows a retry in the tab only; a sent survey or a saved cost loads it again under 'events'.
export const afterConQuery = (event: EventRow) => queryOptions({
	queryKey: ['events', event.id, 'after-con'],
	queryFn: () => loadAfterCon(event),
});

// The numbers survey_results() gives: how many answered, and per question how many answered it and picked each choice.
type SurveyResults = {
	responses: number;
	questions: {
		id: number;
		answered: number;
		counts: number[];
	}[];
};

// How many open answers a card shows before "Alle 34".
const OPEN_ANSWERS_SHOWN = 3;

// A survey that is still a draft was not sent, so it counts as no survey.
const loadConSurvey = async (eventId: number) => {
	const supabase = getSupabase();
	const [surveyResult, scansResult] = await Promise.all([
		supabase.from('surveys').select('*').eq('event_id', eventId).maybeSingle().throwOnError(),
		supabase.from('scans').select('member_id').eq('event_id', eventId).throwOnError(),
	]);

	const survey = surveyResult.data;

	if (!survey || survey.status === 'draft') {
		return null;
	}

	const [questionsResult, resultsResult] = await Promise.all([
		supabase.from('survey_questions').select('*').eq('survey_id', survey.id).order('position').order('id').throwOnError(),
		supabase.rpc('survey_results', { target_survey: survey.id }).throwOnError(),
	]);

	const firstAnswers = new Map<number, string[]>();

	for (const question of questionsResult.data.filter((each) => each.kind === 'open')) {
		const answers = await supabase
			.from('survey_answers')
			.select('text_answer')
			.eq('question_id', question.id)
			.limit(OPEN_ANSWERS_SHOWN)
			.throwOnError();

		firstAnswers.set(question.id, answers.data.map((answer) => answer.text_answer ?? ''));
	}

	return {
		survey,
		isOpen: isSurveyOpen(survey),
		questions: questionsResult.data,
		results: resultsResult.data as SurveyResults,
		firstAnswers,
		scannedPeople: new Set(scansResult.data.map((scan) => scan.member_id)).size,
	};
};

// The survey after a con, for its own "Enquête" page: whether it takes answers as it was when this loaded, its questions,
// how many picked each choice, the first open answers and how many different members were scanned (who the survey was
// for); null while no survey about the con was sent. Sending it from "Na afloop" loads it
// again under 'events'.
export const conSurveyQuery = (eventId: number) => queryOptions({
	queryKey: ['events', eventId, 'survey'],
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
	refresh: [['content', 'surveys']],
});

// The survey, and who gets a push about it.
type SurveySending = {
	surveyId: number;
	audience: Enums<'survey_audience'>;
};

const sendConSurvey = async ({ surveyId, audience }: SurveySending): Promise<void> => {
	await getSupabase().rpc('send_survey', {
		target_survey: surveyId,
		audience,
	}).throwOnError();
};

// Sends the survey to who was there: "Versturen" in its dialog. Whoever has the dashboard as an app gets a push.
export const useSendConSurvey = () => useSave({
	save: sendConSurvey,
	success: 'Verstuurd. Wie het dashboard als app heeft, krijgt een push.',
	failure: 'Versturen lukte niet. Probeer het opnieuw.',
	// The survey shows as sent in "Inhoud › Enquêtes" too.
	refresh: [['events'], ['content', 'surveys']],
});
