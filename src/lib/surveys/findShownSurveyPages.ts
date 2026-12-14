// What: the rules of a survey's pages, under the names of the SQL helpers they follow (migration
// put_survey_questions_on_pages): the answers a question can have (listSurveyAnswerPlaces), whether a condition holds
// (isSurveyConditionMet) and a list of them (areSurveyConditionsMet), and what a member with these answers is shown
// (findShownSurveyPages).
// Why: the fill-in page decides in the browser which pages and follow-up questions show and what is required, and the
// database decides it again when the answers arrive (submit_survey_response()). The two must agree, so each function
// here does what its SQL twin does, step by step, and the tests beside it hold the cases of the pgTAP tests.
// Use: const shown = findShownSurveyPages(pages, answers); const isRequired = shown.some(…);

import type {
	StoredSurveyPage,
	SurveyAnswer,
	SurveyAnswers,
	SurveyCondition,
	SurveyFollowUp,
	SurveyQuestion,
	SurveyShowWhen,
} from '@/lib/surveys/surveyPages';

// One row of findShownSurveyPages(): a question or follow-up question that showed, with the key of its page.
export type ShownSurveyQuestion = {
	pageKey: string;
	question: SurveyQuestion | SurveyFollowUp;
};

// The kinds whose answer is the place of a choice in items.
const CHOICE_KINDS = new Set(['single', 'multiple', 'yes_no', 'list']);

// Text without the spaces around it, as btrim() leaves it: spaces only, not other white space.
const trimSpaces = (text: string): string => text.replace(/^ +| +$/g, '');

// Whether an answer counts: null, an empty list and text of only spaces do not. submit_survey_response() leaves those
// out before it reads the answers, so every function here reads them as no answer at all.
export const isSurveyAnswerGiven = (answer: SurveyAnswer | null | undefined): answer is SurveyAnswer => {
	if (answer === undefined || answer === null) {
		return false;
	}

	if (Array.isArray(answer)) {
		return answer.length > 0;
	}

	if (typeof answer === 'string') {
		return trimSpaces(answer) !== '';
	}

	return true;
};

// list_survey_answer_places(): the numbers an answer can be. A score: 1 to scaleMax. One choice, several choices, yes or
// no and a list: the places of the items from 0, with "Iets anders" one place after the last. An open question: none.
export const listSurveyAnswerPlaces = (question: SurveyQuestion | SurveyFollowUp): number[] => {
	const places: number[] = [];
	const highestScore = question.kind === 'rating' ? (question.scaleMax ?? 0) : 0;
	const choiceCount = CHOICE_KINDS.has(question.kind) ? question.items.length + (question.hasOther ? 1 : 0) : 0;

	for (let score = 1; score <= highestScore; score += 1) {
		places.push(score);
	}

	for (let place = 0; place < choiceCount; place += 1) {
		places.push(place);
	}

	return places;
};

// is_survey_condition_met(): whether a condition holds for an answer, or for no answer (undefined).
//   filled   the question was answered;
//   empty    it was not (also when it did not show);
//   is       it was answered, with one of the values (several choices: one of them is ticked);
//   is_not   it was answered, with none of the values.
export const isSurveyConditionMet = (answer: SurveyAnswer | null | undefined, condition: SurveyShowWhen): boolean => {
	const isGiven = isSurveyAnswerGiven(answer);

	if (condition.operator === 'filled') {
		return isGiven;
	}

	if (condition.operator === 'empty') {
		return !isGiven;
	}

	if (!isGiven) {
		return false;
	}

	// jsonb's @> finds a number in a list of numbers and in itself, and never in text.
	const hasValue = condition.values.some((value) => (Array.isArray(answer) ? answer.includes(value) : answer === value));

	if (condition.operator === 'is') {
		return hasValue;
	}

	if (condition.operator === 'is_not') {
		return !hasValue;
	}

	return false;
};

// are_survey_conditions_met(): whether every condition holds, each for the answer to its questionKey. No conditions all
// hold.
export const areSurveyConditionsMet = (answers: SurveyAnswers, conditions: SurveyCondition[] | undefined): boolean => {
	return (conditions ?? []).every((condition) => isSurveyConditionMet(answers[condition.questionKey], condition));
};

// find_shown_survey_pages(): what a member with these answers is shown, in order: each question that showed, and right
// after it each of its follow-up questions whose showWhen holds. The pages go from the first to the last; a page whose
// rule does not hold sends the member on to the page otherwisePageKey names when that is a later one, or else to the
// next page. A rule reads only the answers to questions shown before it, so an answer to something that did not show
// never counts.
export const findShownSurveyPages = (pages: StoredSurveyPage[], answers: SurveyAnswers): ShownSurveyQuestion[] => {
	const shown: ShownSurveyQuestion[] = [];
	// The answers to the questions shown so far.
	const shownAnswers: SurveyAnswers = {};
	let pagePlace = 0;

	const keepAnswer = (key: string) => {
		const answer = answers[key];

		if (isSurveyAnswerGiven(answer)) {
			shownAnswers[key] = answer;
		}
	};

	while (pagePlace < pages.length) {
		const page = pages[pagePlace];

		// Always a page here; TypeScript cannot tell that from the index.
		if (!page) {
			break;
		}

		if (!areSurveyConditionsMet(shownAnswers, page.rule?.conditions)) {
			const otherwisePlace = pages.findIndex((other) => other.key === page.rule?.otherwisePageKey);

			pagePlace = otherwisePlace > pagePlace ? otherwisePlace : pagePlace + 1;
			continue;
		}

		for (const asked of page.questions) {
			shown.push({
				pageKey: page.key,
				question: asked,
			});
			keepAnswer(asked.key);

			for (const followUp of asked.followUps) {
				if (isSurveyConditionMet(shownAnswers[asked.key], followUp.showWhen)) {
					shown.push({
						pageKey: page.key,
						question: followUp,
					});
					keepAnswer(followUp.key);
				}
			}
		}

		pagePlace += 1;
	}

	return shown;
};
