// What: the words for a survey's conditions: the answers a condition looks for ("1 of 2"), a condition above a
// follow-up question ("Bij 1 of 2", "Als ingevuld"), and a page's rule on the arrow into the page ("Bij Ja"), on the
// line past it ("Bij Nee: pagina 2 overslaan") and above the page on a phone ("Alleen bij Ja op vraag 1").
// Why: an answer is stored as a number (the place of a choice, or the score), so its words come from the question; the
// canvas, the list on a phone and the fields of a question name the same thing with the same words.
// A rule that no longer holds keeps the words it had the last time it held, while the editor still has that version.
// Use: describeSurveyCondition(question, followUp.showWhen);
// describeSurveyAnswers(question, [1, 2]); describeSurveyRule(pages, page, 'skip');
// describeSurveyRuleFrom(pages, page, 'arrow', findSurveyPagesBefore(earlierItems, page.key))

import { formatList } from '@/lib/formatList';
import { getSurveyQuestionTitle, listSurveyAnswers, numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import type { StoredSurveyPage, SurveyAsked, SurveyCondition, SurveyShowWhen } from '@/lib/surveys/surveyPages';

// How a page's rule is said: 'arrow' on the arrow into the page ("Bij Ja"), 'only' above the page in the list on a
// phone ("Alleen bij Ja op vraag 1"), 'skip' on the line past the page ("Bij Nee: pagina 2 overslaan").
export type SurveyRuleWording = 'arrow' | 'only' | 'skip';

// The answers a condition looks for, as a choice: "1 of 2", "Ja", "Misschien of Nee". A number the question no longer
// has (a choice taken away) is left out.
export const describeSurveyAnswers = (question: SurveyAsked, values: number[]): string => {
	const answers = listSurveyAnswers(question);
	const words = values
		.map((value) => answers.find((answer) => answer.place === value)?.word)
		.filter((word): word is string => word !== undefined);

	return formatList(words, 'or');
};

// A condition in words, above a follow-up question and on the arrow into a page: "Bij 1 of 2", "Niet bij Nee", "Als
// ingevuld" or "Als leeg"; "Bij ?" once none of its answers is left.
export const describeSurveyCondition = (question: SurveyAsked, condition: SurveyShowWhen): string => {
	if (condition.operator === 'filled') {
		return 'Als ingevuld';
	}

	if (condition.operator === 'empty') {
		return 'Als leeg';
	}

	const answers = describeSurveyAnswers(question, condition.values) || '?';

	return condition.operator === 'is' ? `Bij ${answers}` : `Niet bij ${answers}`;
};

// One question a rule can look at, with how a sentence names it.
type SurveyNamedQuestion = {
	question: SurveyAsked;
	name: string;
};

// Every question and follow-up question of the pages by key, with how a sentence names it: "vraag 1" for a question,
// its title in quotes for a follow-up question, which has no number of its own.
const nameQuestions = (pages: StoredSurveyPage[]): Map<string, SurveyNamedQuestion> => {
	const numbers = numberSurveyQuestions(pages);
	const named = new Map<string, SurveyNamedQuestion>();

	for (const question of pages.flatMap((page) => page.questions)) {
		named.set(question.key, {
			question,
			name: `vraag ${numbers.get(question.key)}`,
		});

		for (const followUp of question.followUps) {
			named.set(followUp.key, {
				question: followUp,
				name: `“${getSurveyQuestionTitle(followUp)}”`,
			});
		}
	}

	return named;
};

// One condition of a rule as part of a sentence: "bij Ja" on the arrow, "bij Ja op vraag 1" above the page on a phone.
// A condition about a question that was taken away says so, until the rule is changed.
const describeRuleCondition = (condition: SurveyCondition, named: Map<string, SurveyNamedQuestion>, wording: SurveyRuleWording): string => {
	const target = named.get(condition.questionKey);

	if (!target) {
		return 'bij een vraag die er niet meer is';
	}

	const words = describeSurveyCondition(target.question, condition);
	const lowerWords = words.charAt(0).toLowerCase() + words.slice(1);

	if (wording === 'arrow') {
		return lowerWords;
	}

	if (condition.operator === 'filled') {
		return `als ${target.name} is ingevuld`;
	}

	if (condition.operator === 'empty') {
		return `als ${target.name} leeg is`;
	}

	return `${lowerWords} op ${target.name}`;
};

// Who skips the page: on a yes-or-no question with one answer, the other one ("Bij Nee"); otherwise "Anders".
const describeOtherwise = (conditions: SurveyCondition[], named: Map<string, SurveyNamedQuestion>): string => {
	const [condition] = conditions;
	const target = condition && named.get(condition.questionKey);
	const isOneYesOrNo = conditions.length === 1 && target?.question.kind === 'yes_no' && condition?.values.length === 1;

	if (!condition || !target || !isOneYesOrNo || (condition.operator !== 'is' && condition.operator !== 'is_not')) {
		return 'Anders';
	}

	const otherPlace = condition.values[0] === 0 ? 1 : 0;
	const place = condition.operator === 'is' ? otherPlace : condition.values[0] ?? otherPlace;

	return `Bij ${describeSurveyAnswers(target.question, [place])}`;
};

// The pages a member skips when a page's rule does not hold, from that page up to the page its rule leads to (a later
// one), or that page alone.
const listSkippedPageNumbers = (pages: StoredSurveyPage[], page: StoredSurveyPage): string[] => {
	const place = pages.findIndex((each) => each.key === page.key);
	const targetPlace = pages.findIndex((each) => each.key === page.rule?.otherwisePageKey);
	const lastSkipped = targetPlace > place ? targetPlace - 1 : place;
	const numbers: string[] = [];

	for (let skipped = place; skipped <= lastSkipped; skipped += 1) {
		numbers.push(String(skipped + 1));
	}

	return numbers;
};

// A page's rule in words, as `wording` asks (see SurveyRuleWording). Several conditions must all hold, so they are
// joined with "en".
export const describeSurveyRule = (pages: StoredSurveyPage[], page: StoredSurveyPage, wording: SurveyRuleWording): string => {
	const conditions = page.rule?.conditions ?? [];
	const named = nameQuestions(pages);

	if (wording === 'skip') {
		return `${describeOtherwise(conditions, named)}: pagina ${formatList(listSkippedPageNumbers(pages, page))} overslaan`;
	}

	const parts = formatList(conditions.map((condition) => describeRuleCondition(condition, named, wording)));

	if (wording === 'only') {
		return `Alleen ${parts}`;
	}

	return parts.charAt(0).toUpperCase() + parts.slice(1);
};

// A page's rule in words as describeSurveyRule() says it, but from `before`, the version of the pages where it last
// held, when there is one: a rule that no longer holds is still said as it was ("Bij Ja" after Ja and Nee are gone).
export const describeSurveyRuleFrom = (pages: StoredSurveyPage[], page: StoredSurveyPage, wording: SurveyRuleWording, before: StoredSurveyPage[] | undefined): string => {
	const pageBefore = before?.find((each) => each.key === page.key);

	if (!before || !pageBefore) {
		return describeSurveyRule(pages, page, wording);
	}

	return describeSurveyRule(before, pageBefore, wording);
};
