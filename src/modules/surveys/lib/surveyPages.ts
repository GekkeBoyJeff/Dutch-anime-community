// What: the shape of a survey's questions as the database stores them (surveys.pages) and of a filled-in survey's
// answers (survey_responses.answers): pages a member goes through one by one, each with its questions, the follow-up
// questions under an answer, and a rule that decides whether the page shows; and the few rules of that shape: the limits
// the database holds it to, every question listed with its place, the answers a question can have, a score's average,
// what a question without a title is called, its number in the survey, how many questions and pages a survey has in
// words, and whether a page has a rule.
// Why: the generated database types know both columns only as JSON, while the editor, the fill-in page, the results and
// the export all read them, and the database checks them under the same names (find_survey_problem(),
// submit_survey_response(), list_survey_answer_places(), migration put_survey_questions_on_pages).
// Use: const pages = survey.pages as StoredSurveyPage[]; const questions = pages.flatMap((page) => page.questions);
// const answers: SurveyAnswers = { [question.key]: 2 }; listSurveyAnswers(question); numberSurveyQuestions(pages);
// formatSurveyAverage(calculateSurveyAverage(question, counts, answered)); describeSurveySize(pages);
// listSurveyQuestions(pages); <TextInput maxLength={MAX_SURVEY_TITLE} />

// One choice (round buttons), several choices (boxes to tick), yes or no, a score, one choice from a long list with a
// search, or open text.
export type SurveyQuestionKind = 'single' | 'multiple' | 'yes_no' | 'rating' | 'list' | 'open';

// How a condition looks at an answer: it is one of the values (several choices: one of them is ticked), it is none of
// them, the question was answered, or it was not (also when it did not show). "is" and "is_not" hold only for an
// answer; an open answer is only "filled" or "empty".
export type SurveyConditionOperator = 'is' | 'is_not' | 'filled' | 'empty';

// The four ways, in the order the fields of a rule offer them.
export const SURVEY_CONDITION_OPERATORS: SurveyConditionOperator[] = ['is', 'is_not', 'filled', 'empty'];

// When a follow-up question shows: a test on the answer to the question it hangs under. values are the places of the
// choices (or the scores) that "is" and "is_not" look for; empty for "filled" and "empty".
export type SurveyShowWhen = {
	operator: SurveyConditionOperator;
	values: number[];
};

// One condition about an earlier answer: of a page's rule, or a filter on the results.
export type SurveyCondition = SurveyShowWhen & {
	// The question or follow-up question whose answer it looks at, on an earlier page.
	questionKey: string;
};

// A page shows when every condition holds; otherwise the member goes on to the page otherwisePageKey names (a later
// one), or else to the next page.
export type SurveyPageRule = {
	conditions: SurveyCondition[];
	otherwisePageKey?: string;
};

// What a question and a follow-up question both have.
type SurveyAskedFields = {
	// Unique within the survey, and kept by a copy: the answers are stored by it.
	key: string;
	kind: SurveyQuestionKind;
	// The question as it is asked.
	title: string;
	// Whether it must be answered when it shows.
	isRequired: boolean;
	// The choices, in order; an answer is a choice's place, from 0. Two for yes or no, none for a score or open text.
	items: string[];
	// One choice, several choices or a list: "Iets anders" as the last choice, at the place items.length.
	hasOther?: boolean;
	// Shows the choices in another order to each member.
	isShuffled?: boolean;
	// Several choices: how many may be ticked at most.
	maxChoices?: number;
	// A score: 1 to 5 or 1 to 10.
	scaleMax?: 5 | 10;
	// A score: the words at its lowest and highest end.
	lowLabel?: string;
	highLabel?: string;
	// A list: a search above its choices.
	hasSearch?: boolean;
	// Open text: a box of several lines instead of one.
	isLong?: boolean;
	// Open text: how many characters it takes, at most 2000 (the default).
	maxLength?: number;
};

// A question that shows under an answer to the question above it, one level deep.
export type SurveyFollowUp = SurveyAskedFields & {
	showWhen: SurveyShowWhen;
};

export type SurveyQuestion = SurveyAskedFields & {
	followUps: SurveyFollowUp[];
};

// Something a member is asked: a question or a follow-up question, which share SurveyAskedFields.
export type SurveyAsked = SurveyQuestion | SurveyFollowUp;

// One page of a survey, as stored in surveys.pages.
export type StoredSurveyPage = {
	// Unique within the survey, like a question's key.
	key: string;
	// The page's name; may be empty.
	title: string;
	// Without one the page always shows.
	rule?: SurveyPageRule;
	questions: SurveyQuestion[];
};

// One answer: the place of the choice for one choice, yes or no and a list ("Iets anders" at items.length), the score
// for a score, the places of the ticked choices for several choices, the text for an open question.
export type SurveyAnswer = number | number[] | string;

// A filled-in survey's answers by question key, as stored in survey_responses.answers and sent to
// submit_survey_response(). A skipped question has no key.
export type SurveyAnswers = {
	[questionKey: string]: SurveyAnswer;
};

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

// How many choices each kind of question takes, as the database counts them: 2 to 30 for one or more choices, two for
// yes or no, 2 to 200 for a list, none for a score or open text.
export const SURVEY_CHOICE_COUNTS: Record<SurveyQuestionKind, { min: number; max: number }> = {
	single: {
		min: 2,
		max: 30,
	},
	multiple: {
		min: 2,
		max: 30,
	},
	yes_no: {
		min: 2,
		max: 2,
	},
	list: {
		min: 2,
		max: 200,
	},
	rating: {
		min: 0,
		max: 0,
	},
	open: {
		min: 0,
		max: 0,
	},
};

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
