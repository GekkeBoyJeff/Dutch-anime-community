// What: what stops a survey draft from being sent, in plain Dutch for the editor. findSurveyProblems() checks the pages
// the way private.find_survey_problem() and private.find_survey_question_problem() do (migration
// put_survey_questions_on_pages), check by check in the same order, and gives every problem it meets instead of only
// the first: the first one is the problem send_survey() would refuse the survey with. isSurveyRuleProblem() tells the
// problems of a page's rule from the rest.
// Why: the editor greys out "Versturen" and points at what is wrong, such as a rule that no longer holds because the
// question it looks at changed, before send_survey() refuses it. The two must agree, so the tests beside this file hold
// the cases of the pgTAP tests. What the types of surveyPages.ts already rule out (a page that is not an object, a kind
// that is not one of the six, true or false written as text, a follow-up question with follow-up questions of its own)
// is not checked again.
// Use: const problems = findSurveyProblems(pages); const isSendable = problems.length === 0;
// const brokenRules = problems.filter(isSurveyRuleProblem);

import { trimSpaces } from '@/lib/surveys/findShownSurveyPages';
import { getSurveyQuestionTitle, listSurveyAnswers, numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage, SurveyAsked, SurveyCondition, SurveyQuestion, SurveyQuestionKind, SurveyShowWhen } from '@/lib/surveys/surveyPages';

// What is wrong, one for each refusal of the database, with its words there:
//   no-page                          a survey needs a question
//   page-without-key                 page 2 has no key
//   page-title-too-long              page 2 has no title of at most 120 characters
//   page-without-question            page 2 has no question
//   rule-leads-back                  the rule of page 2 leads to a page that is not after it
//   question-without-key             a question has no key of 1 to 100 characters
//   question-without-title           question q has no title of 1 to 200 characters
//   choice-not-a-line                a choice of question q is not a line of 1 to 100 characters
//   wrong-choice-count               question q has the wrong number of choices for its kind
//   other-not-allowed                question q cannot have "Iets anders"
//   wrong-max-choices                question q lets you tick a number of choices it does not have
//   wrong-scale                      question q is not a score up to 5 or 10
//   scale-word-too-long              question q has a word at an end of its score that is not a text of at most 40 characters
//   wrong-max-length                 question q allows no answer of 1 to 2000 characters
//   key-used-twice                   the key k is used more than once
//   condition-question-not-earlier   the rule of page 2 looks at a question that is not on an earlier page
//   condition-on-open-answer         … compares an open answer: only filled or empty can
//   condition-answer-missing         … looks for an answer its question does not have
export type SurveyProblemKind =
	| 'no-page'
	| 'page-without-key'
	| 'page-title-too-long'
	| 'page-without-question'
	| 'rule-leads-back'
	| 'question-without-key'
	| 'question-without-title'
	| 'choice-not-a-line'
	| 'wrong-choice-count'
	| 'other-not-allowed'
	| 'wrong-max-choices'
	| 'wrong-scale'
	| 'scale-word-too-long'
	| 'wrong-max-length'
	| 'key-used-twice'
	| 'condition-question-not-earlier'
	| 'condition-on-open-answer'
	| 'condition-answer-missing';

// One thing that stops the survey from being sent.
export type SurveyProblem = {
	kind: SurveyProblemKind;
	// The page it is on: the page itself, the page of its question, or the page whose rule it is in. None for a survey
	// without pages and for a key used twice.
	pageKey?: string;
	// The question or follow-up question it is in. None for a page and for a page's rule.
	questionKey?: string;
	// For a condition: the question it looks at.
	targetKey?: string;
	// What is wrong, as one line ("Pagina 3 heeft nog geen vraag").
	text: string;
	// For a page's rule that can no longer hold: what that does ("Pagina 2 zou voor niemand verschijnen").
	result?: string;
};

// The kinds that can be about a page's rule: where it sends the others, and its conditions.
const RULE_KINDS: SurveyProblemKind[] = ['rule-leads-back', 'condition-question-not-earlier', 'condition-on-open-answer', 'condition-answer-missing'];

// How many choices each kind takes, as the database counts them, and those words for the editor.
const CHOICE_COUNTS: Record<SurveyQuestionKind, { min: number; max: number; words: string }> = {
	single: {
		min: 2,
		max: 30,
		words: '2 tot 30 keuzes',
	},
	multiple: {
		min: 2,
		max: 30,
		words: '2 tot 30 keuzes',
	},
	yes_no: {
		min: 2,
		max: 2,
		words: 'precies 2 keuzes',
	},
	list: {
		min: 2,
		max: 200,
		words: '2 tot 200 keuzes',
	},
	rating: {
		min: 0,
		max: 0,
		words: 'geen keuzes',
	},
	open: {
		min: 0,
		max: 0,
		words: 'geen keuzes',
	},
};

// How long a key, a title or a word may be, in characters, as the database counts them.
const MAX_KEY = 100;
const MAX_PAGE_TITLE = 120;
const MAX_TITLE = 200;
const MAX_CHOICE = 100;
const MAX_SCALE_WORD = 40;
const MAX_ANSWER_LENGTH = 2000;

// The number of characters in a text as char_length() counts them: an emoji is one, where .length says two.
const countCharacters = (text: string): number => [...text].length;

// Whether a key is one of 1 to 100 characters.
const isKey = (key: string): boolean => countCharacters(key) >= 1 && countCharacters(key) <= MAX_KEY;

// Whether a number is a whole number from 1 up to max, as the database compares a number in JSON.
const isWholeUpTo = (value: number, max: number): boolean => Number.isInteger(value) && value >= 1 && value <= max;

// A question or follow-up question that a survey asks, with the page it is on and, for a follow-up question, the
// question it hangs under: list_survey_questions() in the database.
type SurveyListedQuestion = {
	asked: SurveyAsked;
	pageKey: string;
	// The page's place, from 0.
	pagePlace: number;
	parent?: SurveyQuestion;
};

// Every question and follow-up question in order: each question, then its follow-up questions.
const listQuestions = (pages: StoredSurveyPage[]): SurveyListedQuestion[] => pages.flatMap((page, pagePlace) => page.questions.flatMap((question) => [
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

// How a sentence names a question: "vraag 3", or a follow-up question by its title under the question's number ("de
// vervolgvraag “Wat kan beter?” bij vraag 2").
const nameQuestion = (listed: SurveyListedQuestion, numbers: Map<string, number>): string => {
	if (listed.parent) {
		return `de vervolgvraag “${getSurveyQuestionTitle(listed.asked)}” bij vraag ${numbers.get(listed.parent.key)}`;
	}

	return `vraag ${numbers.get(listed.asked.key)}`;
};

// The same name at the start of a line: "Vraag 3".
const startWithQuestion = (listed: SurveyListedQuestion, numbers: Map<string, number>): string => {
	const name = nameQuestion(listed, numbers);

	return name.charAt(0).toUpperCase() + name.slice(1);
};

// find_survey_question_problem(): the first thing wrong with one question or follow-up question, in the order the
// database checks it.
const findQuestionProblem = (listed: SurveyListedQuestion, numbers: Map<string, number>): SurveyProblem | undefined => {
	const { asked, pageKey } = listed;
	const name = startWithQuestion(listed, numbers);
	const nameInSentence = nameQuestion(listed, numbers);
	const at = {
		pageKey,
		questionKey: asked.key,
	};
	const titleLength = countCharacters(trimSpaces(asked.title));
	const choiceCount = CHOICE_COUNTS[asked.kind];
	const badChoice = asked.items.find((item) => countCharacters(trimSpaces(item)) < 1 || countCharacters(trimSpaces(item)) > MAX_CHOICE);

	if (!isKey(asked.key)) {
		return {
			...at,
			kind: 'question-without-key',
			text: `${name} mist zijn sleutel`,
		};
	}

	if (titleLength < 1 || titleLength > MAX_TITLE) {
		return {
			...at,
			kind: 'question-without-title',
			text: titleLength < 1 ? `${name} heeft nog geen titel` : `De titel van ${nameInSentence} is langer dan ${MAX_TITLE} tekens`,
		};
	}

	if (badChoice !== undefined) {
		return {
			...at,
			kind: 'choice-not-a-line',
			text: trimSpaces(badChoice) === '' ? `${name} heeft een lege keuze` : `${name} heeft een keuze van meer dan ${MAX_CHOICE} tekens`,
		};
	}

	if (asked.items.length < choiceCount.min || asked.items.length > choiceCount.max) {
		return {
			...at,
			kind: 'wrong-choice-count',
			text: `${name} heeft ${choiceCount.words} nodig`,
		};
	}

	if (asked.hasOther && asked.kind !== 'single' && asked.kind !== 'multiple' && asked.kind !== 'list') {
		return {
			...at,
			kind: 'other-not-allowed',
			text: `${name} kan geen “Iets anders” hebben`,
		};
	}

	if (asked.kind === 'multiple' && asked.maxChoices !== undefined && !isWholeUpTo(asked.maxChoices, listSurveyAnswers(asked).length)) {
		return {
			...at,
			kind: 'wrong-max-choices',
			text: `Bij ${nameInSentence} mag je meer aanvinken dan er keuzes zijn`,
		};
	}

	if (asked.kind === 'rating' && asked.scaleMax !== 5 && asked.scaleMax !== 10) {
		return {
			...at,
			kind: 'wrong-scale',
			text: `${name} is geen cijfer van 1 tot 5 of 1 tot 10`,
		};
	}

	if (countCharacters(asked.lowLabel ?? '') > MAX_SCALE_WORD || countCharacters(asked.highLabel ?? '') > MAX_SCALE_WORD) {
		return {
			...at,
			kind: 'scale-word-too-long',
			text: `Een woord bij het cijfer van ${nameInSentence} is langer dan ${MAX_SCALE_WORD} tekens`,
		};
	}

	if (asked.kind === 'open' && asked.maxLength !== undefined && !isWholeUpTo(asked.maxLength, MAX_ANSWER_LENGTH)) {
		return {
			...at,
			kind: 'wrong-max-length',
			text: `Het aantal tekens van ${nameInSentence} moet tussen 1 en ${MAX_ANSWER_LENGTH} liggen`,
		};
	}

	return undefined;
};

// The first thing wrong with each page, in the order the database checks it.
const findPageProblems = (pages: StoredSurveyPage[]): SurveyProblem[] => pages.flatMap((page, place): SurveyProblem[] => {
	const number = place + 1;
	const otherwiseKey = page.rule?.otherwisePageKey;
	const otherwisePlace = pages.findIndex((other) => other.key === otherwiseKey);
	const isOtherwiseLater = pages.some((other, otherPlace) => otherPlace > place && other.key === otherwiseKey);

	if (!isKey(page.key)) {
		return [{
			kind: 'page-without-key',
			pageKey: page.key,
			text: `Pagina ${number} mist zijn sleutel`,
		}];
	}

	if (countCharacters(page.title) > MAX_PAGE_TITLE) {
		return [{
			kind: 'page-title-too-long',
			pageKey: page.key,
			text: `De naam van pagina ${number} is langer dan ${MAX_PAGE_TITLE} tekens`,
		}];
	}

	if (page.questions.length === 0) {
		return [{
			kind: 'page-without-question',
			pageKey: page.key,
			text: `Pagina ${number} heeft nog geen vraag`,
		}];
	}

	if (otherwiseKey !== undefined && !isOtherwiseLater) {
		return [{
			kind: 'rule-leads-back',
			pageKey: page.key,
			text: otherwisePlace === -1
				? `De regel van pagina ${number} stuurt de anderen naar een pagina die er niet meer is`
				: `De regel van pagina ${number} stuurt de anderen terug naar pagina ${otherwisePlace + 1}`,
		}];
	}

	return [];
});

// Every key that is used more than once, pages, questions and follow-up questions together, once each.
const findRepeatedKeys = (pages: StoredSurveyPage[]): SurveyProblem[] => {
	const keys = [...pages.map((page) => page.key), ...listQuestions(pages).map((listed) => listed.asked.key)];
	const repeated = new Set(keys.filter((key, place) => keys.indexOf(key) !== place));

	return [...repeated].map((key) => ({
		kind: 'key-used-twice',
		text: `De sleutel ${key} staat er twee keer in`,
	}));
};

// One condition with what it is in and what it looks at: a follow-up question's showWhen with the question it hangs
// under, or a rule's condition with the question of its key on an earlier page (none when there is no such question).
type SurveyTestedCondition = {
	tested: SurveyShowWhen;
	pageKey: string;
	// The follow-up question the condition is in; none for a page's rule.
	followUp?: SurveyListedQuestion;
	// The page's place, from 0, for a page's rule.
	pagePlace: number;
	targetKey: string;
	target?: SurveyListedQuestion;
};

// Every condition in the database's order: first every follow-up question's, then every rule's, page by page.
const listConditions = (pages: StoredSurveyPage[]): SurveyTestedCondition[] => {
	const listed = listQuestions(pages);
	const followUps = listed.flatMap((each): SurveyTestedCondition[] => {
		if (!each.parent || !('showWhen' in each.asked)) {
			return [];
		}

		return [{
			tested: each.asked.showWhen,
			pageKey: each.pageKey,
			followUp: each,
			pagePlace: each.pagePlace,
			targetKey: each.parent.key,
			target: listed.find((other) => other.asked === each.parent),
		}];
	});
	const rules = pages.flatMap((page, pagePlace) => (page.rule?.conditions ?? []).map((condition: SurveyCondition) => ({
		tested: condition,
		pageKey: page.key,
		pagePlace,
		targetKey: condition.questionKey,
		target: listed.find((other) => other.pagePlace < pagePlace && other.asked.key === condition.questionKey),
	})));

	return [...followUps, ...rules];
};

// Whether a rule's condition can never hold, so the page never shows: it asks for one of answers the question no longer
// has, or for an answer to a question that is not asked before the page (all but "empty" then fail).
const isNeverMet = ({ tested, target }: SurveyTestedCondition): boolean => {
	if (!target) {
		return tested.operator !== 'empty';
	}

	const places = listSurveyAnswers(target.asked).map((answer) => answer.place);

	return tested.operator === 'is' && (target.asked.kind === 'open' || !tested.values.some((value) => places.includes(value)));
};

// The first thing wrong with one condition, in the order the database checks it.
const findConditionProblem = (condition: SurveyTestedCondition, pages: StoredSurveyPage[], numbers: Map<string, number>): SurveyProblem | undefined => {
	const { tested, target, followUp, pageKey, pagePlace, targetKey } = condition;
	const isComparing = tested.operator === 'is' || tested.operator === 'is_not';
	const at = {
		pageKey,
		questionKey: followUp?.asked.key,
		targetKey,
		result: !followUp && isNeverMet(condition) ? `Pagina ${pagePlace + 1} zou voor niemand verschijnen` : undefined,
	};
	const places = target ? listSurveyAnswers(target.asked).map((answer) => answer.place) : [];
	const followUpTitle = followUp ? `“${getSurveyQuestionTitle(followUp.asked)}”` : '';

	if (!target) {
		const elsewhere = listQuestions(pages).find((other) => other.asked.key === targetKey);

		return {
			...at,
			kind: 'condition-question-not-earlier',
			text: elsewhere
				? `${startWithQuestion(elsewhere, numbers)} staat niet meer voor pagina ${pagePlace + 1}`
				: 'De vraag waar de regel naar kijkt, is er niet meer',
		};
	}

	if (isComparing && target.asked.kind === 'open') {
		return {
			...at,
			kind: 'condition-on-open-answer',
			text: followUp
				? `${startWithQuestion(target, numbers)} is nu een open vraag, dus de antwoorden waarbij de vervolgvraag ${followUpTitle} verschijnt bestaan niet meer`
				: `${startWithQuestion(target, numbers)} is nu een open vraag, dus de antwoorden waar de regel naar kijkt bestaan niet meer`,
		};
	}

	if (isComparing && (tested.values.length === 0 || tested.values.some((value) => !places.includes(value)))) {
		return {
			...at,
			kind: 'condition-answer-missing',
			text: followUp
				? `${startWithQuestion(target, numbers)} heeft het antwoord waarbij de vervolgvraag ${followUpTitle} verschijnt niet meer`
				: `${startWithQuestion(target, numbers)} heeft het antwoord waar de regel naar kijkt niet meer`,
		};
	}

	return undefined;
};

// find_survey_problem(): everything that stops these pages from being sent, in the order the database checks it: the
// pages, then every question and follow-up question, then keys used twice, then the conditions.
export const findSurveyProblems = (pages: StoredSurveyPage[]): SurveyProblem[] => {
	if (pages.length === 0) {
		return [{
			kind: 'no-page',
			text: 'Voeg eerst een vraag toe',
		}];
	}

	const numbers = numberSurveyQuestions(pages);
	const questionProblems = listQuestions(pages)
		.map((listed) => findQuestionProblem(listed, numbers))
		.filter((problem): problem is SurveyProblem => problem !== undefined);
	const conditionProblems = listConditions(pages)
		.map((condition) => findConditionProblem(condition, pages, numbers))
		.filter((problem): problem is SurveyProblem => problem !== undefined);

	return [
		...findPageProblems(pages),
		...questionProblems,
		...findRepeatedKeys(pages),
		...conditionProblems,
	];
};

// Whether a problem is in a page's rule: where it sends the others, or one of its conditions. A follow-up question's
// condition is in its question, not in a rule.
export const isSurveyRuleProblem = (problem: SurveyProblem): boolean => RULE_KINDS.includes(problem.kind) && problem.questionKey === undefined;

// The line for the editor's bar: how many rules no longer hold when only rules do ("1 regel klopt niet meer"),
// otherwise the first other problem. None without problems.
export const describeSurveyProblems = (problems: SurveyProblem[]): string | undefined => {
	const otherProblem = problems.find((problem) => !isSurveyRuleProblem(problem));
	const rulePages = new Set(problems.filter(isSurveyRuleProblem).map((problem) => problem.pageKey));

	if (otherProblem) {
		return otherProblem.text;
	}

	if (rulePages.size === 0) {
		return undefined;
	}

	return rulePages.size === 1 ? '1 regel klopt niet meer' : `${rulePages.size} regels kloppen niet meer`;
};
