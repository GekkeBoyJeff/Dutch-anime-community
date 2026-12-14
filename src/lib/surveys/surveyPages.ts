// What: the shape of a survey's questions as the database stores them (surveys.pages) and of a filled-in survey's
// answers (survey_responses.answers): pages a member goes through one by one, each with its questions, the follow-up
// questions under an answer, and a rule that decides whether the page shows.
// Why: the generated database types know both columns only as JSON, while the editor, the fill-in page, the results and
// the export all read them, and the database checks them under the same names (find_survey_problem(),
// submit_survey_response(), migration put_survey_questions_on_pages).
// Use: const pages = survey.pages as StoredSurveyPage[]; const questions = pages.flatMap((page) => page.questions);
// const answers: SurveyAnswers = { [question.key]: 2 };

// One choice (round buttons), several choices (boxes to tick), yes or no, a score, one choice from a long list with a
// search, or open text.
export type SurveyQuestionKind = 'single' | 'multiple' | 'yes_no' | 'rating' | 'list' | 'open';

// How a condition looks at an answer: it is one of the values (several choices: one of them is ticked), it is none of
// them, the question was answered, or it was not (also when it did not show). "is" and "is_not" hold only for an
// answer; an open answer is only "filled" or "empty".
export type SurveyConditionOperator = 'is' | 'is_not' | 'filled' | 'empty';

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
type SurveyQuestionFields = {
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
export type SurveyFollowUp = SurveyQuestionFields & {
	showWhen: SurveyShowWhen;
};

export type SurveyQuestion = SurveyQuestionFields & {
	followUps: SurveyFollowUp[];
};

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
