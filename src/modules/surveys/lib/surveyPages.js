// What: the few rules of a survey's questions as the database stores them (surveys.pages) and of a filled-in survey's
// answers (survey_responses.answers), whose shape stands in surveys.ts: the limits the database holds them to, every
// question listed with its place, the answers a question can have, a score's average, what a question without a title
// is called, its number in the survey, how many questions and pages a survey has in words, and whether a page has a
// rule.
// Why: the editor, the fill-in page, the results and the export all read them, and the database checks them under the
// same names (find_survey_problem(), submit_survey_response(), list_survey_answer_places(), migration
// put_survey_questions_on_pages).
// Use: const questions = pages.flatMap((page) => page.questions); listSurveyAnswers(question);
// numberSurveyQuestions(pages); formatSurveyAverage(calculateSurveyAverage(question, counts, answered));
// describeSurveySize(pages); listSurveyQuestions(pages); <TextInput maxLength={MAX_SURVEY_TITLE} />

import type { StoredSurveyPage, SurveyAsked, SurveyConditionOperator, SurveyQuestion } from '@/modules/surveys/data/surveys';

// The four ways, in the order the fields of a rule offer them.
export const SURVEY_CONDITION_OPERATORS: SurveyConditionOperator[] = ['is', 'is_not', 'filled', 'empty'];

// The answer one place after the last choice, when a question has it (hasOther).
export const OTHER_ANSWER = 'Iets anders';

// How long the database lets a survey's words be, in characters (find_survey_problem(), find_survey_question_problem()):
// a page's name, the title of a question or follow-up question, one choice, a word at an end of a score, and an open
// answer (also how long one may be when the question says nothing shorter).
export const MAX_SURVEY_PAGE_TITLE = 120;
export const MAX_SURVEY_TITLE = 200;
export const MAX_SURVEY_CHOICE = 100;
export const MAX_SURVEY_SCALE_WORD = 40;
export const MAX_SURVEY_ANSWER_LENGTH = 2000;

// Text without the spaces around it, as btrim() leaves it in the database: spaces only, not other white space.
export const trimSpaces = (text: string): string => text.replace(/^ +| +$/g, '');

// A score runs from 1 to this, unless it says 10.
export const DEFAULT_SCALE_MAX = 5;

// One answer a question can have: the number it is stored as, and its words.
export type SurveyAnswerOption = {
	place: number;
	word: string;
};

// Every answer a question can have, in order, as list_survey_answer_places() counts them in the database: each choice
// from 0 with "Iets anders" after the last, or every score from 1; none for an open question. A choice not typed yet is
// called by its place ("Keuze 2").
export const listSurveyAnswers = (asked: SurveyAsked): SurveyAnswerOption[] => {
	if (asked.kind === 'rating') {
		return Array.from({ length: asked.scaleMax ?? DEFAULT_SCALE_MAX }, (_, index) => ({
			place: index + 1,
			word: String(index + 1),
		}));
	}

	const answers = asked.items.map((item, place) => ({
		place,
		word: item.trim() || `Keuze ${place + 1}`,
	}));

	if (asked.hasOther) {
		answers.push({
			place: asked.items.length,
			word: OTHER_ANSWER,
		});
	}

	return answers;
};

// The average of a score: every score times how many gave it, divided by how many answered. counts are in the order
// listSurveyAnswers() gives the scores; null before anyone answered.
export const calculateSurveyAverage = (asked: SurveyAsked, counts: number[], answered: number): number | null => {
	if (answered === 0) {
		return null;
	}

	let total = 0;

	listSurveyAnswers(asked).forEach((answer, index) => {
		total += answer.place * (counts[index] ?? 0);
	});

	return total / answered;
};

// An average score with one decimal: "4,2".
const AVERAGE_FORMAT = new Intl.NumberFormat('nl-NL', {
	minimumFractionDigits: 1,
	maximumFractionDigits: 1,
});

// A score's average as the results and the pdf write it: "4,2", or "–" before anyone answered.
export const formatSurveyAverage = (average: number | null): string => (average === null ? '–' : AVERAGE_FORMAT.format(average));

// A question's title, or until it has one what the cards and the list call it.
export const getSurveyQuestionTitle = (asked: SurveyAsked): string => {
	if (asked.title) {
		return asked.title;
	}

	return 'showWhen' in asked ? 'Nieuwe vervolgvraag' : 'Nieuwe vraag';
};

// One question or follow-up question of a survey, with where it is.
export type SurveyListedQuestion = {
	asked: SurveyAsked;
	pageKey: string;
	// The place of its page, from 0.
	pagePlace: number;
	// The question a follow-up question hangs under; none for a question.
	parent?: SurveyQuestion;
};

// Every question and follow-up question of the pages in order, each question followed by its follow-up questions, as
// list_survey_questions() lists them in the database. The ones a page's rule can look at are those with a pagePlace
// before the page's.
export const listSurveyQuestions = (pages: StoredSurveyPage[]): SurveyListedQuestion[] => pages.flatMap((page, pagePlace) => page.questions.flatMap((question) => [
	{
		asked: question,
		pageKey: page.key,
		pagePlace,
	},
	...question.followUps.map((followUp) => ({
		asked: followUp,
		pageKey: page.key,
		pagePlace,
		parent: question,
	})),
]));

// The number of every question in the survey by its key, counted from 1 over the pages in order. A follow-up question
// has no number of its own.
export const numberSurveyQuestions = (pages: StoredSurveyPage[]): Map<string, number> => {
	const numbers = new Map<string, number>();

	for (const question of pages.flatMap((page) => page.questions)) {
		numbers.set(question.key, numbers.size + 1);
	}

	return numbers;
};

// How many questions and pages a survey has, for the line under its title: "6 vragen · 3 pagina’s". A follow-up question
// has no number, so it is not counted.
export const describeSurveySize = (pages: StoredSurveyPage[]): string => {
	const questionCount = pages.flatMap((page) => page.questions).length;
	const questions = questionCount === 1 ? '1 vraag' : `${questionCount} vragen`;
	const pageWords = pages.length === 1 ? '1 pagina' : `${pages.length} pagina’s`;

	return `${questions} · ${pageWords}`;
};

// Whether a page has a rule that can skip it: one with at least one condition.
export const hasSurveyPageRule = (page: StoredSurveyPage): boolean => (page.rule?.conditions.length ?? 0) > 0;
