// What: the words for a survey's conditions: the answers a condition looks for ("1 of 2"), a condition above a
// follow-up question ("Bij 1 of 2", "Als ingevuld"), and a page's rule on the arrow into the page ("Bij Ja"), on the
// line past it ("Bij Nee: pagina 2 overslaan") and above the page on a phone ("Alleen bij Ja op vraag 1").
// Why: an answer is stored as a number (the place of a choice, or the score), so its words come from the question; the
// canvas, the list on a phone and the fields of a question name the same thing with the same words.
// A rule that no longer holds keeps the words it had the last time it held, while the editor still has that version.
// The questions a condition can look at are offered by the same names, in a list to choose from. The results say with
// the same words which answer opened a follow-up question ("Gaf een 2"), who a rule sent past a page ("62 zeiden Nee en
// sloegen pagina 2 over") and who the results count while filtered ("alleen wie Nee zei op vraag 4"); the page of a
// follow-up question's answers offers the answers that open it by the same words ("Bij een 2").
// Use: describeSurveyCondition(question, followUp.showWhen);
// describeSurveyAnswers(question, [1, 2]); describeSurveyRule(pages, page, 'skip');
// describeSurveyRuleFrom(pages, page, 'arrow', findSurveyPagesBefore(earlierItems, page.key));
// listSurveyQuestionChoices(pages, listSurveyQuestions(pages)); describeOpeningAnswer(question, followUp,
// answer.opened_by); listOpeningAnswers(question, followUp); describeSurveySkip(pages, question, counts);
// describeSurveyFilters(pages, filters)

import { formatList } from '@/lib/formatList';
import { isSurveyConditionMet } from '@/lib/surveys/findShownSurveyPages';
import { getSurveyQuestionTitle, listSurveyAnswers, numberSurveyQuestions } from '@/lib/surveys/surveyPages';
import type {
	StoredSurveyPage,
	SurveyAnswer,
	SurveyAsked,
	SurveyCondition,
	SurveyFollowUp,
	SurveyListedQuestion,
	SurveyShowWhen,
} from '@/lib/surveys/surveyPages';
import type { SelectOptionGroup } from '@/materials/forms/Select/Select';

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

// The questions of the pages as a list to choose from, each page as a group: "1 · Was je bij de stand van DAC?", and
// under a question its follow-up questions as the list on a phone names them ("Bij 1 of 2: Wat kan beter?"). listed
// are the ones to offer (listSurveyQuestions()): those before a page for a condition of its rule, every one with
// answers to pick for a filter on the results.
export const listSurveyQuestionChoices = (pages: StoredSurveyPage[], listed: SurveyListedQuestion[]): SelectOptionGroup[] => {
	const numbers = numberSurveyQuestions(pages);
	const offeredPages = pages.filter((page) => listed.some((each) => each.pageKey === page.key));

	return offeredPages.map((page) => ({
		label: page.title ? `Pagina ${pages.indexOf(page) + 1} · ${page.title}` : `Pagina ${pages.indexOf(page) + 1}`,
		items: listed.filter((each) => each.pageKey === page.key).map(({ asked, parent }) => ({
			value: asked.key,
			label: parent && 'showWhen' in asked
				? `${describeSurveyCondition(parent, asked.showWhen)}: ${getSurveyQuestionTitle(asked)}`
				: `${numbers.get(asked.key)} · ${getSurveyQuestionTitle(asked)}`,
		})),
	}));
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

// The answer of a yes-or-no question that skips a page whose rule is this one condition on it: the other answer for
// "is", the same one for "is niet".
const findSkippingPlace = (condition: SurveyCondition): number => {
	const otherPlace = condition.values[0] === 0 ? 1 : 0;

	return condition.operator === 'is' ? otherPlace : condition.values[0] ?? otherPlace;
};

// Who skips the page: on a yes-or-no question with one answer, the other one ("Bij Nee"); otherwise "Anders".
const describeOtherwise = (conditions: SurveyCondition[], named: Map<string, SurveyNamedQuestion>): string => {
	const [condition] = conditions;
	const target = condition && named.get(condition.questionKey);
	const isOneYesOrNo = conditions.length === 1 && target?.question.kind === 'yes_no' && condition?.values.length === 1;

	if (!condition || !target || !isOneYesOrNo || (condition.operator !== 'is' && condition.operator !== 'is_not')) {
		return 'Anders';
	}

	return `Bij ${describeSurveyAnswers(target.question, [findSkippingPlace(condition)])}`;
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

// One answer above a follow-up question that opens it, as the page of the follow-up question's answers offers it.
export type SurveyOpeningAnswer = {
	// The answer as it is stored: the place of the choice, or the score.
	place: number;
	// "Bij een 2" under a score, "Bij Misschien" under any other question.
	label: string;
};

// The answers above a follow-up question that open it, in order, for the choice on the page of its answers ("Alles ·
// Bij een 1 · Bij een 2"): each answer for which its condition holds, as the database tests it. None when only one
// answer opens it, or when it opens on an empty or an open answer, because there is nothing to choose then.
export const listOpeningAnswers = (parent: SurveyAsked, followUp: SurveyFollowUp): SurveyOpeningAnswer[] => {
	const openingAnswers = listSurveyAnswers(parent).filter((answer) => isSurveyConditionMet(answer.place, followUp.showWhen));

	if (openingAnswers.length < 2) {
		return [];
	}

	return openingAnswers.map((answer) => ({
		place: answer.place,
		label: parent.kind === 'rating' ? `Bij een ${answer.word}` : `Bij ${answer.word}`,
	}));
};

// The answer above a follow-up question that opened it, before an open answer to it: "Gaf een 2" under a score, the
// answer's words under any other question ("Misschien"). Only when several answers open the follow-up question
// (listOpeningAnswers), because otherwise it would say nothing new.
export const describeOpeningAnswer = (parent: SurveyAsked, followUp: SurveyFollowUp, openedBy: SurveyAnswer | null): string | undefined => {
	if (listOpeningAnswers(parent, followUp).length === 0 || openedBy === null || typeof openedBy === 'string') {
		return undefined;
	}

	const words = describeSurveyAnswers(parent, Array.isArray(openedBy) ? openedBy : [openedBy]);

	return parent.kind === 'rating' ? `Gaf een ${words}` : words;
};

// Who a later page's rule sent past it, on the card of a yes-or-no question: `title` "62 zeiden Nee", `text` "en
// sloegen pagina 2 over. Zij gingen meteen naar Volgend jaar."
export type SurveySkip = {
	title: string;
	text: string;
};

// A count with a dot per thousand: "1.204".
const NUMBER_FORMAT = new Intl.NumberFormat('nl-NL');

// What a yes-or-no question decided about the pages after it: when a later page shows only at one of its answers (its
// rule is that one condition), whoever gave the other answer skipped that page, and any after it up to the page the
// rule leads to, as describeSurveyRule() says it with 'skip'. counts are how many gave each answer. Undefined when no
// page's rule looks at the question alone.
export const describeSurveySkip = (pages: StoredSurveyPage[], question: SurveyAsked, counts: number[]): SurveySkip | undefined => {
	const isSkippingOn = (page: StoredSurveyPage) => {
		const conditions = page.rule?.conditions ?? [];
		const [condition] = conditions;

		return conditions.length === 1
			&& condition?.questionKey === question.key
			&& (condition.operator === 'is' || condition.operator === 'is_not')
			&& condition.values.length === 1;
	};
	const skippedPage = question.kind === 'yes_no' ? pages.find(isSkippingOn) : undefined;
	const condition = skippedPage?.rule?.conditions[0];

	if (!skippedPage || !condition) {
		return undefined;
	}

	const place = findSkippingPlace(condition);
	const count = counts[place] ?? 0;
	const skippedNumbers = listSkippedPageNumbers(pages, skippedPage);
	// The numbers count from 1, so the last skipped page's number is the place of the page after it.
	const nextPlace = Number(skippedNumbers.at(-1));
	const nextPage = pages[nextPlace];
	const nextName = nextPage?.title || `pagina ${nextPlace + 1}`;
	const isOne = count === 1;
	const said = isOne ? '1 zei' : `${NUMBER_FORMAT.format(count)} zeiden`;
	const skipped = isOne ? 'sloeg' : 'sloegen';
	const went = isOne ? 'Die ging' : 'Zij gingen';
	const ended = isOne ? 'Die was' : 'Zij waren';
	const after = nextPage ? `${went} meteen naar ${nextName}.` : `${ended} meteen klaar.`;

	return {
		title: `${said} ${describeSurveyAnswers(question, [place])}`,
		text: `en ${skipped} pagina ${formatList(skippedNumbers)} over. ${after}`,
	};
};

// Who the results count while they are narrowed to answers, after "van 214": "alleen wie Nee zei op vraag 4", "alleen
// wie een 2 gaf op vraag 2", "alleen wie Ja zei op “Mogen we je hierover mailen?”"; with more filters, how many ("2
// filters").
export const describeSurveyFilters = (pages: StoredSurveyPage[], filters: SurveyCondition[]): string => {
	const [filter] = filters;
	const target = filter && nameQuestions(pages).get(filter.questionKey);

	if (!filter || !target || filters.length > 1) {
		return `${filters.length} filters`;
	}

	const answers = describeSurveyAnswers(target.question, filter.values);

	return target.question.kind === 'rating' ? `alleen wie een ${answers} gaf op ${target.name}` : `alleen wie ${answers} zei op ${target.name}`;
};
