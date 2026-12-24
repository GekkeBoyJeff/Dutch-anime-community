// The surveys of "Inhoud › Enquêtes": the list, one survey with its pages of questions, its numbers and its open
// answers (also narrowed to who gave an answer, to the answer that opened a follow-up question, or to a searched text),
// and making, changing, sending and closing a survey. A con's "Enquête" page loads its numbers and the results per
// question here too, and "Start" what members want. Whoever has access to "Inhoud" reads every survey, and its numbers
// and open answers without names through survey_results() and survey_open_answers(); edit access changes a draft, reads
// the responses for the export and sees who answered with a name, and send_survey() and close_survey() check it all
// again.

import { infiniteQueryOptions, keepPreviousData, queryOptions, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { loadInPages } from '@/data/loadInPages';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { formatPeople } from '@/lib/formatPeople';
import { buildSurveyAnswersUrl } from '@/lib/urls/buildSurveyUrls';
import type { RadioGroupOption } from '@/materials/forms/RadioGroup/RadioGroup';
import type { SegmentedControlItem } from '@/materials/forms/SegmentedControl/SegmentedControl';
import type { SurveyAnswerProps } from '@/modules/surveys/components/SurveyAnswer/SurveyAnswer';
import type { SurveyFollowUpResult, SurveyQuestionResult } from '@/modules/surveys/components/SurveyResultCard/SurveyResultCard';
import { describeOpeningAnswer, describeSurveySkip, listOpeningAnswers } from '@/modules/surveys/lib/describeSurveyCondition';
import { describeFillMode } from '@/modules/surveys/lib/fillModes';
import { SURVEY_AUDIENCE_LABELS } from '@/modules/surveys/lib/surveyAudiences';
import type {
	StoredSurveyPage,
	SurveyAnswer,
	SurveyAnswers,
	SurveyAsked,
	SurveyCondition,
	SurveyFollowUp,
	SurveyQuestion,
} from '@/modules/surveys/lib/surveyPages';
import { listSurveyAnswers, listSurveyQuestions, numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { Enums, Tables, TablesUpdate } from '@/types/database.types';

// Every save about a survey loads the surveys again: the list, the survey, its numbers and a con's survey. Only the
// editor's own saves of the pages do not (useSurveyPagesAutosave).
const SURVEYS_KEY = ['surveys'];

// The toast for a change the database did not take.
const FAILURE = 'Dat lukte niet. Probeer het opnieuw.';

// How many answers to an open question its card of the results shows before "Alle 64", here and on a con's "Enquête"
// page.
const OPEN_ANSWERS_SHOWN = 6;

// How many answers to an open follow-up question show under the card of its question, before "Alle 11".
const FOLLOW_UP_ANSWERS_SHOWN = 2;

// How many open answers the page of one question shows at a time: with the card after them, four rows of three on a
// desktop. "Meer laden" adds as many.
const ANSWERS_PER_PAGE = 11;

// What survey_results() gives back: the numbers of a survey, per page and per question in order.
export type SurveyNumbers = {
	// How many filled it in.
	responses: number;
	// How many of them answered every question they were shown.
	complete: number;
	// How many filled it in each way.
	modes: {
		anonymous: number;
		discord_name: number;
		account: number;
	};
	// How many members there are, for "van 4.512 leden".
	members: number;
	// How many members got the push when it was sent.
	audience_count: number | null;
	// The responses that carry a name, for edit access only: their id, the name and how they were filled in.
	people: {
		response: string;
		name: string;
		mode: Enums<'survey_fill_mode'>;
	}[];
	// Per page: how many people it showed to.
	pages: {
		key: string;
		people: number;
	}[];
	// Per question and follow-up question: how many answered it, and per answer it can have (each choice, "Iets anders"
	// last, or each score) how many picked it; none for an open question.
	questions: {
		key: string;
		answered: number;
		counts: number[];
	}[];
};

// One answer to an open question, as survey_open_answers() gives it.
export type SurveyOpenAnswer = {
	text: string;
	// The answer to the question above a follow-up question that opened it; null for a question of its own.
	opened_by: SurveyAnswer | null;
	mode: Enums<'survey_fill_mode'>;
	// For edit access, the name it was given with; null when anonymous.
	name: string | null;
};

// What survey_open_answers() gives back: how many answers match, and one page of them.
type SurveyOpenAnswerPage = {
	total: number;
	answers: SurveyOpenAnswer[];
};

// Which answers to an open question a list holds.
export type SurveyAnswerSelection = {
	// Only of the responses that gave these answers, as the filters on the results narrow them; none: every response.
	filters: SurveyCondition[];
	// Under a follow-up question, only the answers that the answer at this place above it opened ("Bij een 2"); null:
	// all of them.
	openedBy: number | null;
	// Only the answers that hold this text, in any case; empty: all of them.
	search: string;
};

// Every answer to the question.
const EVERY_ANSWER: SurveyAnswerSelection = {
	filters: [],
	openedBy: null,
	search: '',
};

// The value of "Alles" in the choice of the answer that opened a follow-up question.
export const ALL_ANSWERS = 'all';

// The page of one open question or open follow-up question: the survey with its pages, the question, how many answered
// it and, for a follow-up question that several answers open, the choice between those answers.
export type QuestionAnswers = {
	survey: Tables<'surveys'>;
	pages: StoredSurveyPage[];
	// The open question or open follow-up question.
	asked: SurveyAsked;
	// The question a follow-up question hangs under; none for a question of its own.
	parent?: SurveyQuestion;
	// How many answered it.
	answered: number;
	// "Alles", then each answer that opens the follow-up question, each with how many answers it opened ("Bij een 2 ·
	// 7"); none for a question of its own, or a follow-up question that one answer opens.
	openings: SegmentedControlItem<string>[];
};

// A survey as its row and its pages of questions. The database's types know surveys.pages only as JSON; it holds the
// shape of StoredSurveyPage.
export type LoadedSurvey = {
	survey: Tables<'surveys'>;
	pages: StoredSurveyPage[];
};

const toLoadedSurvey = (survey: Tables<'surveys'>): LoadedSurvey => ({
	survey,
	pages: survey.pages as StoredSurveyPage[],
});

const loadSurveys = async (): Promise<LoadedSurvey[]> => {
	const { data } = await getSupabase().from('surveys').select('*').order('created_at', { ascending: false }).throwOnError();

	return data.map(toLoadedSurvey);
};

// Every survey with its pages, newest first, for "Inhoud › Enquêtes" and the surveys "Nieuwe enquête" can copy; the
// surveys after a con are among them.
export const surveysQuery = () => queryOptions({
	queryKey: SURVEYS_KEY,
	queryFn: loadSurveys,
});

// What "Nieuwe enquête" makes: a copy or a blank survey, about a con or about nothing in particular.
type NewSurvey = {
	// The earlier survey it copies. Defaults to none: a blank survey.
	source?: LoadedSurvey;
	// The con it is about, when it is made from that con's "Na afloop". Defaults to none.
	eventId?: number;
};

// The most characters a survey's title has (surveys.title).
const TITLE_MAX_LENGTH = 120;

// What a copy's title ends in: "Hoe was Animecon? (kopie)".
const COPY_SUFFIX = ' (kopie)';

// Without a source the database starts it with no pages; either way it closes in 14 days (the column's default).
const createSurvey = async ({ source, eventId }: NewSurvey): Promise<number> => {
	const { data } = await getSupabase()
		.from('surveys')
		.insert({
			title: source ? `${source.survey.title.slice(0, TITLE_MAX_LENGTH - COPY_SUFFIX.length)}${COPY_SUFFIX}` : 'Nieuwe enquête',
			pages: source?.pages,
			event_id: eventId,
		})
		.select('id')
		.single()
		.throwOnError();

	return data.id;
};

// Makes a draft from "Nieuwe enquête": a copy of an earlier survey, "<titel> (kopie)" with every page, question,
// follow-up question and rule of it, or a blank "Nieuwe enquête"; from a con's "Na afloop" linked to that con. RLS lets
// only Inhoud with edit access make it, and link it only to a con, which has at most one survey. Returns its id, so the
// page opens it in its editor.
export const useCreateSurvey = () => useSave({
	save: createSurvey,
	failure: FAILURE,
	// A con's survey also shows on its event ("Na afloop").
	refresh: [SURVEYS_KEY, ['events']],
});

// RLS hides a draft from whoever has no access to "Inhoud", so it is then null, as a survey that does not exist.
const loadSurvey = async (surveyId: number): Promise<LoadedSurvey | null> => {
	const { data } = await getSupabase().from('surveys').select('*').eq('id', surveyId).maybeSingle().throwOnError();

	return data ? toLoadedSurvey(data) : null;
};

// One survey with its pages of questions in order: a draft for its editor, a sent one for its results; null when it
// does not exist.
export const surveyQuery = (surveyId: number) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId],
	queryFn: () => loadSurvey(surveyId),
});

// The same survey for a draft's editor, loaded again each time the editor opens: the editor starts from its pages once,
// so it must not start from an older copy in the cache.
export const surveyEditorQuery = (surveyId: number) => queryOptions({
	...surveyQuery(surveyId),
	refetchOnMount: 'always',
});

// The numbers of a survey, for its results, the page of one open question, a con's "Enquête" page and "Wat leden
// willen" on "Start"; with filters, only of the responses that gave those answers. survey_results() refuses whoever
// has no access to "Inhoud", and gives the names of who answered only to edit access.
export const loadSurveyNumbers = async (surveyId: number, filters: SurveyCondition[] = []): Promise<SurveyNumbers> => {
	const { data } = await getSupabase().rpc('survey_results', {
		target_survey: surveyId,
		filters,
	}).throwOnError();

	// survey_results() returns jsonb, which the generated types only know as Json.
	return data as SurveyNumbers;
};

// What members want: the first choice question of the newest sent survey, with its numbers.
export type MembersWish = {
	surveyId: number;
	surveyTitle: string;
	responses: number;
	choices: string[];
	counts: number[];
	answered: number;
	// The survey's first open question, for "Ideeën uit de enquête". Undefined when it has none.
	openQuestionKey?: string;
};

// How many of the newest sent surveys are looked at for a choice question.
const RECENT_SURVEYS = 10;

// A survey with only scores and open questions is skipped.
const loadMembersWish = async (): Promise<MembersWish | null> => {
	const { data } = await getSupabase()
		.from('surveys')
		.select('id, title, pages')
		.neq('status', 'draft')
		.order('sent_at', { ascending: false })
		.limit(RECENT_SURVEYS)
		.throwOnError();

	const isChoice = (question: SurveyQuestion) => question.kind === 'single' || question.kind === 'multiple';
	const surveys = data.map((survey) => ({
		...survey,
		questions: (survey.pages as StoredSurveyPage[]).flatMap((page) => page.questions),
	}));
	const survey = surveys.find((each) => each.questions.some(isChoice));
	const choiceQuestion = survey?.questions.find(isChoice);

	if (!survey || !choiceQuestion) {
		return null;
	}

	const numbers = await loadSurveyNumbers(survey.id);
	const choiceNumbers = numbers.questions.find((question) => question.key === choiceQuestion.key);

	return {
		surveyId: survey.id,
		surveyTitle: survey.title,
		responses: numbers.responses,
		choices: choiceQuestion.items,
		counts: choiceNumbers?.counts ?? [],
		answered: choiceNumbers?.answered ?? 0,
		openQuestionKey: survey.questions.find((question) => question.kind === 'open')?.key,
	};
};

// "Wat leden willen" on the leaders' "Start": the first choice question of the newest sent survey that has one, with its
// numbers (survey_results() gives them to anyone with access to "Inhoud", without names); null when no sent survey has
// a choice question.
export const membersWishQuery = () => queryOptions({
	queryKey: [...SURVEYS_KEY, 'members-wish'],
	queryFn: loadMembersWish,
});

// One page of the answers to an open question that the selection holds: from place `skip` on, at most `size`.
// survey_open_answers() refuses whoever has no access to "Inhoud", and gives the names only to edit access.
const loadOpenAnswerPage = async (surveyId: number, questionKey: string, selection: SurveyAnswerSelection, skip: number, size: number) => {
	const { data } = await getSupabase().rpc('survey_open_answers', {
		target_survey: surveyId,
		question_key: questionKey,
		filters: selection.filters,
		opened_by: selection.openedBy ?? undefined,
		search: selection.search,
		skip,
		size,
	}).throwOnError();

	// survey_open_answers() returns jsonb, which the generated types only know as Json.
	return data as SurveyOpenAnswerPage;
};

// One answer as its card shows it.
export type SurveyOpenAnswerItem = {
	// What was written.
	text: string;
	// Who gave it: "Anoniem", "Discord-naam" or "Ingelogd", or for edit access the name it was given with.
	answeredBy: string;
	// Under a follow-up question that several answers open, the answer that opened it ("Gaf een 2"); none otherwise.
	openingAnswer?: string;
};

// An open answer as its card on the page of all answers shows it: its text, who gave it ("Anoniem", or the name for
// edit access) and, under a follow-up question that several answers open, the answer that opened it ("Gaf een 2").
const toAnswerItem = (answer: SurveyOpenAnswer, asked: SurveyAsked, parent?: SurveyQuestion): SurveyOpenAnswerItem => ({
	text: answer.text,
	answeredBy: describeFillMode(answer.mode, answer.name),
	openingAnswer: parent && 'showWhen' in asked ? describeOpeningAnswer(parent, asked, answer.opened_by) : undefined,
});

// The same answer under its question's results, with who gave it all on one line: "Gaf een 2 · Anoniem".
const toResultAnswer = (answer: SurveyOpenAnswer, asked: SurveyAsked, parent?: SurveyQuestion): SurveyAnswerProps => {
	const { text, answeredBy, openingAnswer } = toAnswerItem(answer, asked, parent);

	return {
		text,
		caption: openingAnswer ? `${openingAnswer} · ${answeredBy}` : answeredBy,
	};
};

// The first answers to an open question or follow-up question, for its card, in the order "Alle N" lists them, each
// with who gave it. None for another kind, and no request before anyone answered.
const loadFirstAnswers = async (
	surveyId: number,
	asked: SurveyAsked,
	answered: number,
	filters: SurveyCondition[],
	parent?: SurveyQuestion,
): Promise<SurveyAnswerProps[]> => {
	if (asked.kind !== 'open' || answered === 0) {
		return [];
	}

	const page = await loadOpenAnswerPage(surveyId, asked.key, { ...EVERY_ANSWER, filters }, 0, parent ? FOLLOW_UP_ANSWERS_SHOWN : OPEN_ANSWERS_SHOWN);

	return page.answers.map((answer) => toResultAnswer(answer, asked, parent));
};

// One page of a sent survey's results, as its loader shapes it: the page, its place, how many it showed to, and its
// questions with their numbers.
export type SurveyResultPageItem = {
	page: StoredSurveyPage;
	// Its place among the pages, from 0, for "Pagina 2".
	place: number;
	people: number;
	results: SurveyQuestionResult[];
};

// Every page of a survey with how many it showed to and its questions with their numbers: the results page by page, and
// the cards of a con's "Enquête" page. Each question has its number, how many its page showed to, its follow-up
// questions with their numbers, the first answers of what is open with the address of all of them and, for a
// yes-or-no question a later page's rule looks at, who that rule sent past the page. With filters, everything counts
// only the responses that gave those answers, and the address of all answers keeps them. survey_results() has an entry
// for every page and question; one without counts as unanswered. The open answers load side by side.
export const loadQuestionResults = async (
	surveyId: number,
	pages: StoredSurveyPage[],
	numbers: SurveyNumbers,
	filters: SurveyCondition[] = [],
): Promise<SurveyResultPageItem[]> => {
	const numbersByKey = new Map(numbers.questions.map((entry) => [entry.key, entry]));
	const peopleByPage = new Map(numbers.pages.map((page) => [page.key, page.people]));
	const questionNumbers = numberSurveyQuestions(pages);

	const countAnswers = (key: string) => ({
		answered: numbersByKey.get(key)?.answered ?? 0,
		counts: numbersByKey.get(key)?.counts ?? [],
	});

	const loadFollowUp = async (question: SurveyQuestion, followUp: SurveyFollowUp): Promise<SurveyFollowUpResult> => {
		const counted = countAnswers(followUp.key);

		return {
			question: followUp,
			...counted,
			firstAnswers: await loadFirstAnswers(surveyId, followUp, counted.answered, filters, question),
			answersUrl: buildSurveyAnswersUrl(surveyId, followUp.key, filters),
		};
	};

	const loadQuestion = async (question: SurveyQuestion, people: number): Promise<SurveyQuestionResult> => {
		const counted = countAnswers(question.key);
		const [firstAnswers, followUps] = await Promise.all([
			loadFirstAnswers(surveyId, question, counted.answered, filters),
			Promise.all(question.followUps.map((followUp) => loadFollowUp(question, followUp))),
		]);

		return {
			answersUrl: buildSurveyAnswersUrl(surveyId, question.key, filters),
			number: questionNumbers.get(question.key) ?? 0,
			question,
			shownTo: people,
			...counted,
			firstAnswers,
			followUps,
			skip: describeSurveySkip(pages, question, counted.counts),
		};
	};

	return Promise.all(pages.map(async (page, place) => {
		const people = peopleByPage.get(page.key) ?? 0;

		return {
			page,
			place,
			people,
			results: await Promise.all(page.questions.map((question) => loadQuestion(question, people))),
		};
	}));
};

// The numbers of a survey and every question with its own, narrowed by filters. The pages come from the survey's own
// query, which its page has loaded already.
const loadSurveyResults = async (surveyId: number, filters: SurveyCondition[], client: QueryClient) => {
	const [loaded, numbers] = await Promise.all([
		client.query(surveyQuery(surveyId)),
		loadSurveyNumbers(surveyId, filters),
	]);

	return {
		numbers,
		resultPages: await loadQuestionResults(surveyId, loaded?.pages ?? [], numbers, filters),
	};
};

// The results of a sent survey, of the responses that gave the answers in filters (none: all of them): how many
// answered and how, who with a name, and page by page how many it showed to and per question its numbers, its follow-up
// questions and its first open answers. While other filters load, the page keeps the results it showed.
export const surveyResultsQuery = (surveyId: number, filters: SurveyCondition[] = []) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId, 'results', filters],
	queryFn: ({ client }) => loadSurveyResults(surveyId, filters, client),
	placeholderData: keepPreviousData,
});

// The survey comes from its own query, which its results have loaded already. The counts come from survey_results(), of
// the responses that answered the question and gave the answers in filters: the question's own count is how many
// answered it, and the counts of the question above a follow-up question are, per answer, how many of those it opened.
// They do not follow the search, so they stay put while you type.
const loadQuestionAnswers = async (surveyId: number, questionKey: string, filters: SurveyCondition[], client: QueryClient): Promise<QuestionAnswers | null> => {
	const answeredIt: SurveyCondition = {
		questionKey,
		operator: 'filled',
		values: [],
	};
	const [loaded, numbers] = await Promise.all([
		client.query(surveyQuery(surveyId)),
		loadSurveyNumbers(surveyId, [...filters, answeredIt]),
	]);
	const listed = loaded ? listSurveyQuestions(loaded.pages).find((each) => each.asked.key === questionKey) : undefined;

	if (!loaded || !listed || listed.asked.kind !== 'open') {
		return null;
	}

	const { asked, parent } = listed;
	const numbersByKey = new Map(numbers.questions.map((entry) => [entry.key, entry]));
	const answered = numbersByKey.get(questionKey)?.answered ?? 0;
	const openingAnswers = parent && 'showWhen' in asked ? listOpeningAnswers(parent, asked) : [];
	// survey_results() counts the answers of the question above in the order listSurveyAnswers() gives them.
	const parentAnswers = parent ? listSurveyAnswers(parent) : [];
	const parentCounts = parent ? numbersByKey.get(parent.key)?.counts ?? [] : [];
	const openings = openingAnswers.map((answer) => ({
		value: String(answer.place),
		label: answer.label,
		count: parentCounts[parentAnswers.findIndex((each) => each.place === answer.place)] ?? 0,
	}));

	return {
		survey: loaded.survey,
		pages: loaded.pages,
		asked,
		parent,
		answered,
		openings: openings.length > 0
			? [
				{
					value: ALL_ANSWERS,
					label: 'Alles',
					count: answered,
				},
				...openings,
			]
			: [],
	};
};

// The page of one open question or open follow-up question ("Alle 64"), of the responses that gave the answers in
// filters (none: all of them): the survey, the question, how many answered it and, under a follow-up question that
// several answers open, how many answers each of them opened. Null when the survey, or an open question by that key in
// it, does not exist. Its answers load in openAnswersQuery.
export const questionAnswersQuery = (surveyId: number, questionKey: string, filters: SurveyCondition[] = []) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId, 'answers', questionKey, filters],
	queryFn: ({ client }) => loadQuestionAnswers(surveyId, questionKey, filters, client),
});

// The answers to one open question or open follow-up question that the selection holds, eleven at a time ("Meer laden"
// loads the next), each with who gave it and the answer that opened it, and how many there are. While another selection
// loads, the list keeps the answers it showed.
export const openAnswersQuery = (surveyId: number, asked: SurveyAsked, selection: SurveyAnswerSelection, parent?: SurveyQuestion) => infiniteQueryOptions({
	queryKey: [...SURVEYS_KEY, surveyId, 'answers', asked.key, selection],
	queryFn: ({ pageParam }) => loadOpenAnswerPage(surveyId, asked.key, selection, pageParam, ANSWERS_PER_PAGE),
	initialPageParam: 0,
	getNextPageParam: (lastPage, allPages) => {
		const loaded = allPages.flatMap((page) => page.answers).length;

		return loaded < lastPage.total ? loaded : undefined;
	},
	select: (data) => ({
		items: data.pages.flatMap((page) => page.answers.map((answer) => toAnswerItem(answer, asked, parent))),
		count: data.pages.at(-1)?.total ?? 0,
	}),
	placeholderData: keepPreviousData,
});

// Every answer to one open question that the selection holds (none: every answer), also for read access: for the pdf,
// and for the csv of one question, loaded when its "Exporteren" is pressed.
export const loadAllOpenAnswers = (surveyId: number, questionKey: string, selection: SurveyAnswerSelection = EVERY_ANSWER) => loadInPages(async (from, to) => {
	const page = await loadOpenAnswerPage(surveyId, questionKey, selection, from, to - from + 1);

	// loadOpenAnswerPage throws when the database refuses, so there is no error left to pass on.
	return {
		data: page.answers,
		error: null,
	};
});

// One open question or open follow-up question with every answer to it, at the back of the pdf.
export type SurveyReportAnswers = {
	asked: SurveyAsked;
	// The question a follow-up question hangs under; none for a question of its own.
	parent?: SurveyQuestion;
	// Every answer, with who gave it and, under a follow-up question that several answers open, the answer that opened
	// it ("Gaf een 2 · Anoniem").
	items: SurveyAnswerProps[];
};

// Every answer to each open question and open follow-up question that has any, in the order of the survey, each
// with who gave it and, under a follow-up question that several answers open, the answer that opened it ("Gaf een 2 ·
// Anoniem"); with filters, only of the responses that gave those answers. The pages come from the survey's own query.
const loadReportAnswers = async (surveyId: number, filters: SurveyCondition[], client: QueryClient): Promise<SurveyReportAnswers[]> => {
	const loaded = await client.query(surveyQuery(surveyId));
	const openQuestions = listSurveyQuestions(loaded?.pages ?? []).filter(({ asked }) => asked.kind === 'open');
	const groups = await Promise.all(openQuestions.map(async ({ asked, parent }) => {
		const answers = await loadAllOpenAnswers(surveyId, asked.key, {
			...EVERY_ANSWER,
			filters,
		});

		return {
			asked,
			parent,
			items: answers.map((answer) => toResultAnswer(answer, asked, parent)),
		};
	}));

	return groups.filter((group) => group.items.length > 0);
};

// "Alle open antwoorden achteraan" in the pdf of a survey's results, and how many pages they take in "Exporteren":
// every answer to each open question that has any. survey_open_answers() refuses whoever has no access to "Inhoud", and
// gives the names only to edit access.
export const surveyReportAnswersQuery = (surveyId: number, filters: SurveyCondition[] = []) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId, 'report-answers', filters],
	queryFn: ({ client }) => loadReportAnswers(surveyId, filters, client),
});

// Every response to a survey with how it was filled in and its answers, for the csv: RLS gives them to edit access
// only. Loaded when "Exporteren" is pressed.
export const loadResponses = async (surveyId: number) => {
	const responses = await loadInPages((from, to) => getSupabase()
		.from('survey_responses')
		.select('id, mode, answers')
		.eq('survey_id', surveyId)
		.order('id')
		.range(from, to));

	return responses.map((response) => ({
		...response,
		answers: response.answers as SurveyAnswers,
	}));
};

// One group that can get the push, as a card: its name ('Alle leden'), the line under it ('Iedereen', the con's name,
// '38 mensen') and its icon, with who it is to the database as its value ('everyone', 'scanned' and so on).
export type SendSurveyAudience = RadioGroupOption & {
	value: Enums<'survey_audience'>;
};

// The groups "Enquête versturen" offers the push to, in the order it shows them: every member first; then for a survey
// about a con (its event id) who was at that con, under the con's name, and the con's staff; for any other survey who
// came to a meetup this year and the staff (stand-staff and up). send_survey() takes the con's groups only for a survey
// about a con. count_staff() gives each staff's size, only to Inhoud with edit access, because the editors may not read
// the members or a con's staff themselves. Loaded by the click on "Versturen", so the dialog does not change while it
// is open.
export const loadSurveyAudiences = async (eventId: number | null): Promise<SendSurveyAudience[]> => {
	const supabase = getSupabase();
	const everyone: SendSurveyAudience = {
		value: 'everyone',
		label: SURVEY_AUDIENCE_LABELS.everyone,
		description: 'Iedereen',
		icon: 'users',
	};

	if (eventId === null) {
		const { data: staffCount } = await supabase.rpc('count_staff').throwOnError();

		return [
			everyone,
			{
				value: 'meetup_visitors',
				label: SURVEY_AUDIENCE_LABELS.meetup_visitors,
				description: 'Dit jaar',
				icon: 'calendar',
			},
			{
				value: 'staff',
				label: SURVEY_AUDIENCE_LABELS.staff,
				description: formatPeople(staffCount),
				icon: 'users',
			},
		];
	}

	const [conResult, staffResult] = await Promise.all([
		supabase.from('events').select('name').eq('id', eventId).single().throwOnError(),
		supabase.rpc('count_staff', { target_event: eventId }).throwOnError(),
	]);

	return [
		everyone,
		{
			value: 'scanned',
			label: SURVEY_AUDIENCE_LABELS.scanned,
			description: conResult.data.name,
			icon: 'calendar',
		},
		{
			value: 'con_staff',
			label: SURVEY_AUDIENCE_LABELS.con_staff,
			description: formatPeople(staffResult.data),
			icon: 'users',
		},
	];
};

// How long after the last change a draft's pages are saved, so typing a word is one save and not one per letter.
const PAGES_SAVE_DELAY = 800;

// The pages of a draft as its editor changes them, saved as a whole: a moment after the last change
// (PAGES_SAVE_DELAY), and only when they differ from what is saved, so undoing back to them saves again. Saves run one
// after the other, so an older save never lands after a newer one. A failed save shows in the editor's bar, not as a
// toast, and the next change saves the pages again. After a save the surveys count as changed without loading again
// (refetchType 'none'): the open editor's own query of this survey does not load again after every save, and "Inhoud ›
// Enquêtes" loads the list when it opens. "Versturen" calls flushPages first: it saves what still waits and says
// whether what is on screen is saved. The policy on surveys takes the pages only while the survey is a draft.
export const useSurveyPagesAutosave = (surveyId: number, openedPages: StoredSurveyPage[], pages: StoredSurveyPage[]) => {
	const queryClient = useQueryClient();
	// The pages as the database holds them, as JSON. A ref, because a save waiting in line compares with what the save
	// before it stored.
	const savedPages = useRef(JSON.stringify(openedPages));
	// The same, for the bar that says whether what is on screen is saved.
	const [savedText, setSavedText] = useState(() => JSON.stringify(openedPages));
	const [hasSaveFailed, setHasSaveFailed] = useState(false);
	// The saves, one after the other.
	const saving = useRef<Promise<void>>(Promise.resolve());

	// useCallback keeps it the same function between renders, so the effect below runs again only when the pages change.
	const savePages = useCallback((toSave: StoredSurveyPage[]) => {
		saving.current = saving.current.then(async () => {
			const text = JSON.stringify(toSave);

			if (text === savedPages.current) {
				return;
			}

			try {
				await getSupabase().from('surveys').update({ pages: toSave }).eq('id', surveyId).throwOnError();
				savedPages.current = text;
				setSavedText(text);
				setHasSaveFailed(false);
				queryClient.invalidateQueries({
					queryKey: surveysQuery().queryKey,
					refetchType: 'none',
				});
			} catch {
				// The bar says "Niet opgeslagen"; the next change saves the pages again.
				setHasSaveFailed(true);
			}
		});
	}, [queryClient, surveyId]);

	useEffect(() => {
		if (JSON.stringify(pages) === savedPages.current) {
			return undefined;
		}

		const timer = setTimeout(() => savePages(pages), PAGES_SAVE_DELAY);

		return () => clearTimeout(timer);
	}, [pages, savePages]);

	const flushPages = async (): Promise<boolean> => {
		if (JSON.stringify(pages) !== savedPages.current) {
			savePages(pages);
		}

		await saving.current;

		return JSON.stringify(pages) === savedPages.current;
	};

	return {
		isSaved: JSON.stringify(pages) === savedText,
		hasSaveFailed,
		flushPages,
	};
};

// Which survey, and its new settings.
type SurveySettingsChange = {
	surveyId: number;
	change: TablesUpdate<'surveys'>;
};

// Saves the title, the ways to fill in and the closing day of a draft: "Instellingen".
export const useSaveSurveySettings = () => useSave({
	save: ({ surveyId, change }: SurveySettingsChange) => getSupabase().from('surveys').update(change).eq('id', surveyId).throwOnError(),
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
});

// Which survey, and who gets the push.
type SurveySending = {
	surveyId: number;
	audience: Enums<'survey_audience'>;
};

// Sends a draft: "Versturen" in its editor, also for the survey after a con. send_survey checks it all again: a
// draft, pages that are right (at least one question, every rule about a question before it), the closing day not
// over, and a con's groups only for a survey about a con; and it keeps the group and how many members got it. The
// survey then shows its results.
export const useSendSurvey = () => useSave({
	save: ({ surveyId, audience }: SurveySending) => getSupabase().rpc('send_survey', {
		target_survey: surveyId,
		audience,
	}).throwOnError(),
	success: 'Verstuurd. Deel de link ook zelf.',
	failure: 'Niet verstuurd. Staat de sluitdatum nog in de toekomst?',
	// A con's survey also shows on its event ("Na afloop").
	refresh: [SURVEYS_KEY, ['events']],
});

// Closes a sent survey before its closing day: "Sluiten". No answers come in after it; the ones given stay.
export const useCloseSurvey = () => useSave({
	save: (surveyId: number) => getSupabase().rpc('close_survey', { target_survey: surveyId }).throwOnError(),
	success: 'De enquête is gesloten.',
	failure: FAILURE,
	refresh: [SURVEYS_KEY, ['events']],
});
