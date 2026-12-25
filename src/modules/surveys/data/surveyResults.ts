// What the answers to a sent survey add up to: its numbers and its open answers (also narrowed to who gave an answer, to
// the answer that opened a follow-up question, or to a searched text), its results question by question, the pdf and the
// csv; also on a con's "Enquête" page, and what members want on "Start". Whoever has access to "Inhoud" reads the
// numbers and the open answers without names through survey_results() and survey_open_answers(); edit access reads the
// responses for the export and sees who answered with a name.

import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { loadInPages } from '@/data/loadInPages';
import { getSupabase } from '@/data/supabase';
import { buildSurveyAnswersUrl } from '@/lib/urls/buildSurveyUrls';
import { SURVEYS_KEY, surveyQuery } from '@/modules/surveys/data/surveys';
import type { StoredSurveyPage, SurveyAnswer, SurveyAnswers, SurveyAsked, SurveyCondition, SurveyFollowUp, SurveyQuestion } from '@/modules/surveys/data/surveys';
import { describeOpeningAnswer, describeSurveySkip, listOpeningAnswers } from '@/modules/surveys/lib/describeSurveyCondition';
import { describeFillMode } from '@/modules/surveys/lib/fillModes';
import { listSurveyAnswers, listSurveyQuestions, numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { Enums, Tables } from '@/types/database.types';
import type { SegmentedControlProps } from '@/types/shapes';

type SegmentedControlItem = SegmentedControlProps['items'][number];

// A follow-up question with how many answered it, which SurveyQuestionChart writes as a note on the bars of the
// answers that open it. SurveyFollowUpResult adds its own numbers to it.
export type SurveyFollowUpCount = {
	question: SurveyFollowUp;
	answered: number;
};

// One follow-up question with its numbers and, when it is open, its first answers.
export type SurveyFollowUpResult = SurveyFollowUpCount & {
	// How many gave each answer it can have, in order; none when it is open.
	counts: number[];
	// Its first answers with who gave them, when it is open; none otherwise.
	firstAnswers: SurveyOpenAnswerItem[];
	// The page of all its answers, for "Alle 11" when it is open. Defaults to none: no link, as on paper.
	answersUrl?: string;
};

// One question of a survey with its numbers, its follow-up questions and, for an open question, its first answers.
export type SurveyQuestionResult = {
	// The page of all its answers, for "Alle 64" when it is open. Defaults to none: no link, as on paper.
	answersUrl?: string;
	// Its number in the survey, from 1.
	number: number;
	question: SurveyQuestion;
	// How many answered it.
	answered: number;
	// How many its page showed to, for "148 antwoorden van 152" when fewer answered.
	shownTo: number;
	// How many gave each answer it can have (each choice, "Iets anders" last, or each score), in order; none for an open
	// question.
	counts: number[];
	// The first answers to an open question with who gave them; none for any other question.
	firstAnswers: SurveyOpenAnswerItem[];
	followUps: SurveyFollowUpResult[];
	// For a yes-or-no question a later page's rule looks at: who that rule sent past the page.
	skip?: SurveySkip;
	// A long list shows every answer instead of its five most picked with "Alle 12 keuzes", as on paper, where nothing
	// can be clicked. Defaults to false.
	isEveryChoiceShown?: boolean;
};

// Who a later page's rule sent past it, on the card of a yes-or-no question: `title` "62 zeiden Nee", `text` "en
// sloegen pagina 2 over. Zij gingen meteen naar Volgend jaar."
export type SurveySkip = {
	title: string;
	text: string;
};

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

// No filters: every response counts, as on "Wie" whatever "Resultaten" is narrowed to, and in an export without
// "Alleen het filter".
export const NO_FILTERS: SurveyCondition[] = [];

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
	openings: SegmentedControlItem[];
};

// The numbers of a survey, for its results, the page of one open question, a con's "Enquête" page and "Wat leden
// willen" on "Start"; with filters, only of the responses that gave those answers. survey_results() refuses whoever
// has no access to "Inhoud", and gives the names of who answered only to edit access.
const loadSurveyNumbers = async (surveyId: number, filters: SurveyCondition[] = []): Promise<SurveyNumbers> => {
	// A POST, although it only reads: a GET carries the filters in its URL, where the client writes a list as a database
	// list, which the database cannot read as JSON.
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
	// A POST, although it only reads, for its filters (loadSurveyNumbers says why).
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

// One answer as its card shows it: on the page of all answers, under its question's results and in the pdf.
export type SurveyOpenAnswerItem = {
	// What was written.
	text: string;
	// Who gave it: "Anoniem", "Discord-naam" or "Ingelogd", or for edit access the name it was given with.
	answeredBy: string;
	// Under a follow-up question that several answers open, the answer that opened it ("Gaf een 2"); none otherwise.
	openingAnswer?: string;
};

// An open answer as its card shows it: its text, who gave it ("Anoniem", or the name for edit access) and, under a
// follow-up question that several answers open, the answer that opened it ("Gaf een 2").
const toAnswerItem = (answer: SurveyOpenAnswer, asked: SurveyAsked, parent?: SurveyQuestion): SurveyOpenAnswerItem => ({
	text: answer.text,
	answeredBy: describeFillMode(answer.mode, answer.name),
	openingAnswer: parent && 'showWhen' in asked ? describeOpeningAnswer(parent, asked, answer.opened_by) : undefined,
});

// The first answers to an open question or follow-up question, for its card, in the order "Alle N" lists them, each
// with who gave it. None for another kind, and no request before anyone answered.
const loadFirstAnswers = async (
	surveyId: number,
	asked: SurveyAsked,
	answered: number,
	filters: SurveyCondition[],
	parent?: SurveyQuestion,
): Promise<SurveyOpenAnswerItem[]> => {
	if (asked.kind !== 'open' || answered === 0) {
		return [];
	}

	const page = await loadOpenAnswerPage(surveyId, asked.key, { ...EVERY_ANSWER, filters }, 0, parent ? FOLLOW_UP_ANSWERS_SHOWN : OPEN_ANSWERS_SHOWN);

	return page.answers.map((answer) => toAnswerItem(answer, asked, parent));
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
const loadQuestionResults = async (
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
	const listed = loaded ? listSurveyQuestions(loaded.pages).find((each: { asked: SurveyAsked }) => each.asked.key === questionKey) : undefined;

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
	const openings = openingAnswers.map((answer: { place: number; label: string }) => ({
		value: String(answer.place),
		label: answer.label,
		count: parentCounts[parentAnswers.findIndex((each: { place: number }) => each.place === answer.place)] ?? 0,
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
	items: SurveyOpenAnswerItem[];
};

// Every answer to each open question and open follow-up question that has any, in the order of the survey, each
// with who gave it and, under a follow-up question that several answers open, the answer that opened it ("Gaf een 2 ·
// Anoniem"); with filters, only of the responses that gave those answers. The pages come from the survey's own query.
const loadReportAnswers = async (surveyId: number, filters: SurveyCondition[], client: QueryClient): Promise<SurveyReportAnswers[]> => {
	const loaded = await client.query(surveyQuery(surveyId));
	const openQuestions = listSurveyQuestions(loaded?.pages ?? []).filter(({ asked }: { asked: SurveyAsked }) => asked.kind === 'open');
	const groups = await Promise.all(openQuestions.map(async ({ asked, parent }: { asked: SurveyAsked; parent?: SurveyQuestion }) => {
		const answers = await loadAllOpenAnswers(surveyId, asked.key, {
			...EVERY_ANSWER,
			filters,
		});

		return {
			asked,
			parent,
			items: answers.map((answer) => toAnswerItem(answer, asked, parent)),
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

// What a con's "Enquête" page loads: the sent survey, every question with its numbers, the survey's numbers, and who
// it was for.
export type LoadedConSurvey = {
	survey: Tables<'surveys'>;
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
		// The con's page shows the questions as one list of cards, without the pages.
		results: resultPages.flatMap((resultPage) => resultPage.results),
		numbers,
		// A scan that lost its member (two years old, or of a forgotten member) is nobody in particular.
		scannedPeople: new Set(scansResult.data.flatMap((scan) => (scan.member_id === null ? [] : [scan.member_id]))).size,
	};
};

// The survey after a con, for its own "Enquête" page: how many answered, every question with how many picked each
// choice or its first answers, and how many different members were scanned (who the survey was for); null while no
// survey about the con was sent. Sending it loads it again under 'surveys'.
export const conSurveyQuery = (eventId: number) => queryOptions({
	queryKey: ['surveys', 'con', eventId],
	queryFn: () => loadConSurvey(eventId),
});
