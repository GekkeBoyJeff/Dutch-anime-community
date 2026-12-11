// The surveys of "Inhoud › Enquêtes": the list, one survey with its questions, its numbers and its open answers, and
// making, changing, sending and closing a survey. A con's "Enquête" page loads its numbers and the results per question
// here too, and "Start" what members want. Whoever has access to "Inhoud" reads every survey and its answers without
// names (RLS, survey_results()); edit access changes a draft and sees who answered with a name, and send_survey() and
// close_survey() check it all again.

import { infiniteQueryOptions, keepPreviousData, queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { loadInPages } from '@/data/loadInPages';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { SurveyQuestionResult } from '@/materials/dashboard/surveys/SurveyResultCard/SurveyResultCard';
import type { Enums, Tables, TablesInsert, TablesUpdate } from '@/types/database.types';

// Every save about a survey loads the surveys again: the list, the survey, its numbers and a con's survey.
const SURVEYS_KEY = ['surveys'];

// The toast for a change the database did not take.
const FAILURE = 'Dat lukte niet. Probeer het opnieuw.';

// How many open answers a card of the results shows before "Alle 88", here and on a con's "Enquête" page.
const OPEN_ANSWERS_SHOWN = 3;

// How many open answers the page of one question shows at a time; "Meer laden" adds as many.
const ANSWERS_PER_PAGE = 8;

// An answer that says no more than "nee", "geen idee" or "-", in any case and with any punctuation around it. It is a
// regular expression because the database does the filtering (PostgREST's imatch), so "Meer laden" and the count
// agree.
const NO_IDEA = '^[^[:alnum:]]*(nee|nope|geen( idee)?|niks|niets|nvt|n\\.v\\.t|weet (ik )?niet)?[^[:alnum:]]*$';

// "Alles" shows every answer to an open question; "Met een idee" leaves out the answers that only say no.
export type AnswerFilter = 'all' | 'idea';

// What survey_results() gives back: the numbers of a survey, per question in order.
export type SurveyNumbers = {
	// How many filled it in.
	responses: number;
	// How many members there are, for "van 4.512 leden".
	members: number;
	// How many of the responses are anonymous.
	anonymous: number;
	// The other responses: their id, the name they carry and how they were filled in.
	people: {
		response: string;
		name: string;
		mode: Enums<'survey_fill_mode'>;
	}[];
	// Per question: how many answered it, and per choice (or score 1 to 5) how many picked it.
	questions: {
		id: number;
		answered: number;
		counts: number[];
	}[];
};

// The page of one open question: its survey with the questions and the numbers.
export type QuestionAnswers = {
	survey: Tables<'surveys'>;
	questions: Tables<'survey_questions'>[];
	numbers: SurveyNumbers;
	// How many answers to the question are more than a plain no ("Met een idee").
	ideaCount: number;
};

const loadSurveys = async () => {
	const { data } = await getSupabase().from('surveys').select('*').order('created_at', { ascending: false }).throwOnError();

	return data;
};

// Every survey, newest first, for "Inhoud › Enquêtes"; the surveys after a con are among them.
export const surveysQuery = () => queryOptions({
	queryKey: SURVEYS_KEY,
	queryFn: loadSurveys,
});

const createSurvey = async (): Promise<number> => {
	const { data } = await getSupabase().from('surveys').insert({ title: 'Nieuwe enquête' }).select('id').single().throwOnError();

	return data.id;
};

// Makes a draft: "Nieuwe enquête". Returns its id, so the page opens it.
export const useCreateSurvey = () => useSave({
	save: createSurvey,
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
});

// A survey's questions in their order: the order of its results, of the editor and of the columns of its export. A
// con's "Enquête" page loads them the same way.
export const selectQuestions = (surveyId: number) => getSupabase()
	.from('survey_questions')
	.select('*')
	.eq('survey_id', surveyId)
	.order('position')
	.order('id')
	.throwOnError();

// RLS hides a draft from whoever has no access to "Inhoud", so it is then null, as a survey that does not exist.
const loadSurvey = async (surveyId: number) => {
	const [survey, questions] = await Promise.all([
		getSupabase().from('surveys').select('*').eq('id', surveyId).maybeSingle().throwOnError(),
		selectQuestions(surveyId),
	]);

	if (!survey.data) {
		return null;
	}

	return {
		survey: survey.data,
		questions: questions.data,
	};
};

// One survey with its questions in order, for its page: a draft in its editor, a sent one at its results; null when it
// does not exist.
export const surveyQuery = (surveyId: number) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId],
	queryFn: () => loadSurvey(surveyId),
});

// The numbers of a survey, for its results, the page of one open question, a con's "Enquête" page and "Wat leden
// willen" on "Start". survey_results() refuses whoever has no access to "Inhoud", and gives the names of who answered
// only to edit access.
export const loadSurveyNumbers = async (surveyId: number): Promise<SurveyNumbers> => {
	const { data } = await getSupabase().rpc('survey_results', { target_survey: surveyId }).throwOnError();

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
	openQuestionId?: number;
};

// How many of the newest sent surveys are looked at for a choice question.
const RECENT_SURVEYS = 10;

// A survey with only scores and open questions is skipped.
const loadMembersWish = async (): Promise<MembersWish | null> => {
	const supabase = getSupabase();
	const surveys = await supabase
		.from('surveys')
		.select('id, title')
		.neq('status', 'draft')
		.order('sent_at', { ascending: false })
		.limit(RECENT_SURVEYS)
		.throwOnError();

	const questions = await supabase
		.from('survey_questions')
		.select('*')
		.in('survey_id', surveys.data.map((survey) => survey.id))
		.order('position')
		.order('id')
		.throwOnError();

	const isChoice = (kind: string) => kind === 'single' || kind === 'multiple';
	const survey = surveys.data.find((each) => questions.data.some((question) => question.survey_id === each.id && isChoice(question.kind)));
	const ownQuestions = questions.data.filter((question) => question.survey_id === survey?.id);
	const choiceQuestion = ownQuestions.find((question) => isChoice(question.kind));

	if (!survey || !choiceQuestion) {
		return null;
	}

	const numbers = await loadSurveyNumbers(survey.id);
	const choiceNumbers = numbers.questions.find((question) => question.id === choiceQuestion.id);

	return {
		surveyId: survey.id,
		surveyTitle: survey.title,
		responses: numbers.responses,
		choices: choiceQuestion.items,
		counts: choiceNumbers?.counts ?? [],
		answered: choiceNumbers?.answered ?? 0,
		openQuestionId: ownQuestions.find((question) => question.kind === 'open')?.id,
	};
};

// "Wat leden willen" on the leaders' "Start": the first choice question of the newest sent survey that has one, with its
// numbers (survey_results() gives them to anyone with access to "Inhoud", without names); null when no sent survey has
// a choice question.
export const membersWishQuery = () => queryOptions({
	queryKey: [...SURVEYS_KEY, 'members-wish'],
	queryFn: loadMembersWish,
});

// The first answers to one open question, for its card: the first ones sent, in the order "Alle N" lists them.
const loadFirstAnswers = async (questionId: number) => {
	const { data } = await getSupabase()
		.from('survey_answers')
		.select('text_answer')
		.eq('question_id', questionId)
		.order('response_id')
		.limit(OPEN_ANSWERS_SHOWN)
		.throwOnError();

	return data.map((answer) => answer.text_answer ?? '');
};

// Every question of a survey with its numbers and, for an open question, its first answers: the cards of its results
// and of a con's "Enquête" page. survey_results() has an entry for every question; one without counts as unanswered.
export const loadQuestionResults = async (questions: Tables<'survey_questions'>[], numbers: SurveyNumbers): Promise<SurveyQuestionResult[]> => {
	const numbersById = new Map(numbers.questions.map((entry) => [entry.id, entry]));
	const results: SurveyQuestionResult[] = [];

	for (const question of questions) {
		const questionNumbers = numbersById.get(question.id);

		results.push({
			question,
			answered: questionNumbers?.answered ?? 0,
			counts: questionNumbers?.counts ?? [],
			firstAnswers: question.kind === 'open' ? await loadFirstAnswers(question.id) : [],
		});
	}

	return results;
};

// The numbers of a survey and every question with its own. The questions come from the survey's own query, which its
// page has loaded already.
const loadSurveyResults = async (surveyId: number, client: QueryClient) => {
	const [loaded, numbers] = await Promise.all([
		client.query(surveyQuery(surveyId)),
		loadSurveyNumbers(surveyId),
	]);

	return {
		numbers,
		results: await loadQuestionResults(loaded?.questions ?? [], numbers),
	};
};

// The results of a sent survey: how many answered and who, and per question its numbers and the first open answers.
export const surveyResultsQuery = (surveyId: number) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId, 'results'],
	queryFn: ({ client }) => loadSurveyResults(surveyId, client),
});

// survey_results() refuses whoever may not read the answers. A survey that does not exist is null, as on its own page.
const loadQuestionAnswers = async (surveyId: number, questionId: number): Promise<QuestionAnswers | null> => {
	const [loaded, numbers, ideas] = await Promise.all([
		loadSurvey(surveyId),
		loadSurveyNumbers(surveyId),
		getSupabase()
			.from('survey_answers')
			.select('question_id', {
				count: 'exact',
				head: true,
			})
			.eq('question_id', questionId)
			.not('text_answer', 'is', null)
			.not('text_answer', 'imatch', NO_IDEA)
			.throwOnError(),
	]);

	if (!loaded) {
		return null;
	}

	return {
		...loaded,
		numbers,
		ideaCount: ideas.count ?? 0,
	};
};

// The page of one open question ("Alle 88"): the survey with its questions and numbers, and how many answers have an
// idea; null when the survey does not exist.
export const questionAnswersQuery = (surveyId: number, questionId: number) => queryOptions({
	queryKey: [...SURVEYS_KEY, surveyId, 'answers', questionId],
	queryFn: () => loadQuestionAnswers(surveyId, questionId),
});

// One page of answers from `from` on, matching the filter and the search, with how many match in all.
const loadOpenAnswers = async (questionId: number, filter: AnswerFilter, search: string, from: number) => {
	let query = getSupabase()
		.from('survey_answers')
		.select('text_answer', { count: 'exact' })
		.eq('question_id', questionId)
		.not('text_answer', 'is', null);

	if (filter === 'idea') {
		query = query.not('text_answer', 'imatch', NO_IDEA);
	}

	if (search.trim() !== '') {
		// % and _ are wildcards in ilike; escaped, a typed % searches for a percent sign.
		query = query.ilike('text_answer', `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`);
	}

	const { data, count } = await query
		.order('response_id')
		.range(from, from + ANSWERS_PER_PAGE - 1)
		.throwOnError();

	return {
		texts: data.map((answer) => answer.text_answer ?? ''),
		count: count ?? 0,
	};
};

// The answers to one open question, eight at a time ("Meer laden" loads the next), with how many match the filter and
// the search. While another filter or search loads, the list keeps the answers it showed.
export const openAnswersQuery = (surveyId: number, questionId: number, filter: AnswerFilter, search: string) => infiniteQueryOptions({
	queryKey: [...SURVEYS_KEY, surveyId, 'answers', questionId, filter, search],
	queryFn: ({ pageParam }) => loadOpenAnswers(questionId, filter, search, pageParam),
	initialPageParam: 0,
	getNextPageParam: (lastPage, allPages) => {
		const loaded = allPages.flatMap((page) => page.texts).length;

		return loaded < lastPage.count ? loaded : undefined;
	},
	select: (data) => ({
		texts: data.pages.flatMap((page) => page.texts),
		count: data.pages.at(-1)?.count ?? 0,
	}),
	placeholderData: keepPreviousData,
});

// Every answer to the given questions, for the export. Loaded when "Exporteren" is pressed.
export const loadAllAnswers = (questionIds: number[]) => loadInPages((from, to) => getSupabase()
	.from('survey_answers')
	.select('*')
	.in('question_id', questionIds)
	.order('response_id')
	.order('question_id')
	.range(from, to));

// Every response to a survey with how it was filled in, for the csv. Loaded when "Exporteren" is pressed.
export const loadResponses = (surveyId: number) => loadInPages((from, to) => getSupabase()
	.from('survey_responses')
	.select('id, mode')
	.eq('survey_id', surveyId)
	.order('id')
	.range(from, to));

// The size of the staff, for "De staff" in the dialog that sends a survey. Only the number: the editors may not read
// the members themselves. Loaded when the dialog opens.
export const countStaff = async (): Promise<number> => {
	const { data } = await getSupabase().rpc('count_staff').throwOnError();

	return data;
};

// Adds a question to a draft: "Vraag toevoegen".
export const useAddQuestion = () => useSave({
	save: (question: TablesInsert<'survey_questions'>) => getSupabase().from('survey_questions').insert(question).throwOnError(),
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
});

// Which question, and what changes in it.
type QuestionChange = {
	questionId: number;
	change: TablesUpdate<'survey_questions'>;
};

// Changes a question of a draft: "Aanpassen" in its ⋯ menu.
export const useChangeQuestion = () => useSave({
	save: ({ questionId, change }: QuestionChange) => getSupabase().from('survey_questions').update(change).eq('id', questionId).throwOnError(),
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
});

// Removes a question from a draft: "Verwijderen" in its ⋯ menu.
export const useRemoveQuestion = () => useSave({
	save: (question: Tables<'survey_questions'>) => getSupabase().from('survey_questions').delete().eq('id', question.id).throwOnError(),
	success: (question) => `${question.title} is uit de enquête.`,
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
});

// A question and its neighbour, which swap places.
type QuestionSwap = {
	question: Tables<'survey_questions'>;
	other: Tables<'survey_questions'>;
};

const swapQuestions = async ({ question, other }: QuestionSwap): Promise<void> => {
	const supabase = getSupabase();
	await supabase.from('survey_questions').update({ position: other.position }).eq('id', question.id).throwOnError();
	await supabase.from('survey_questions').update({ position: question.position }).eq('id', other.id).throwOnError();
};

// Moves a question one place up ("Eerder") or down ("Later") by swapping it with its neighbour. Two changes, so the
// survey loads again after a failure too: one of them may have been saved.
export const useMoveQuestion = () => useSave({
	save: swapQuestions,
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
	refreshAfterFailure: true,
});

// The question to copy, and the questions of its survey.
type QuestionCopy = {
	question: Tables<'survey_questions'>;
	questions: Tables<'survey_questions'>[];
};

// The copy goes right under the original: every question after it moves one place down first.
const copyQuestion = async ({ question, questions }: QuestionCopy): Promise<void> => {
	const supabase = getSupabase();
	const later = questions.filter((other) => other.position > question.position);

	await Promise.all(later.map((other) => supabase
		.from('survey_questions')
		.update({ position: other.position + 1 })
		.eq('id', other.id)
		.throwOnError()));
	await supabase.from('survey_questions').insert({
		survey_id: question.survey_id,
		position: question.position + 1,
		kind: question.kind,
		title: question.title,
		items: question.items,
		is_required: question.is_required,
	}).throwOnError();
};

// Copies a question under itself: "Dupliceren" in its ⋯ menu. Several changes, so the survey loads again after a
// failure too.
export const useCopyQuestion = () => useSave({
	save: copyQuestion,
	success: 'De kopie staat eronder.',
	failure: FAILURE,
	refresh: [SURVEYS_KEY],
	refreshAfterFailure: true,
});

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

// Sends a draft: "Versturen" on its page, and in the dialog of a con's "Na afloop". send_survey checks it all again: a
// draft, at least one question, the closing day not over. The survey then shows its results.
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
