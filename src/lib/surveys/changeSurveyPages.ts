// What: the changes the survey editor makes to a draft's pages, each a function from the pages to new pages: adding and
// changing a question, adding a follow-up question, adding and naming a page; and the ⋯ menus of a question and of a
// page, which move it or take it away.
// Why: the canvas and the list on a phone change a draft the same way, as one value with one undo history
// (useEditHistory). An answer is stored as the place of its choice, so when choices are added or taken away, every
// condition about that question is moved along and keeps looking at the same answers.
// Use: onPagesChange((pages) => addSurveyQuestion(pages, page.key, startQuestion('rating', crypto.randomUUID())));
// <Menu items={buildPageMenuItems(pages, page.key, onPagesChange)} />

import type { StoredSurveyPage, SurveyFollowUp, SurveyQuestion } from '@/lib/surveys/surveyPages';
import type { MenuItem } from '@/materials/components/Menu/Menu';

// Where the answers of one question went after its choices or its scale changed: the key of the question (or
// follow-up question), and the new place of each old place, undefined for an answer that is gone.
export type SurveyAnswersMove = {
	key: string;
	toPlace: (place: number) => number | undefined;
};

// A change to the pages as the editor makes it: a function from the pages to new pages, and the field it was typed in,
// so typing in one field is one step for "Ongedaan maken" (useEditHistory).
export type SurveyPagesChange = (update: (pages: StoredSurveyPage[]) => StoredSurveyPage[], group?: string) => void;

// Up or to the left (-1, "Eerder"), down or to the right (1, "Later").
type SurveyStep = -1 | 1;

const moveValues = (values: number[], toPlace: SurveyAnswersMove['toPlace']): number[] => values
	.map(toPlace)
	.filter((place): place is number => place !== undefined);

// Every condition about the question looks at the same answers again: the follow-up questions under it and the
// conditions of every page's rule.
const moveAnswers = (pages: StoredSurveyPage[], { key, toPlace }: SurveyAnswersMove): StoredSurveyPage[] => pages.map((page) => ({
	...page,
	rule: page.rule && {
		...page.rule,
		conditions: page.rule.conditions.map((condition) => (condition.questionKey === key
			? {
				...condition,
				values: moveValues(condition.values, toPlace),
			}
			: condition)),
	},
	questions: page.questions.map((question) => (question.key === key
		? {
			...question,
			followUps: question.followUps.map((followUp) => ({
				...followUp,
				showWhen: {
					...followUp.showWhen,
					values: moveValues(followUp.showWhen.values, toPlace),
				},
			})),
		}
		: question)),
}));

// Changes one question of the pages, found by its key.
const changeQuestionByKey = (pages: StoredSurveyPage[], key: string, change: (question: SurveyQuestion) => SurveyQuestion): StoredSurveyPage[] => pages.map((page) => ({
	...page,
	questions: page.questions.map((question) => (question.key === key ? change(question) : question)),
}));

// Puts the question in the place of the one with its key; with `moved`, every condition about the answers that moved
// follows them.
export const changeSurveyQuestion = (pages: StoredSurveyPage[], question: SurveyQuestion, moved?: SurveyAnswersMove): StoredSurveyPage[] => {
	const changed = changeQuestionByKey(pages, question.key, () => question);

	return moved ? moveAnswers(changed, moved) : changed;
};

// Adds the question at the end of the page with this key, or, when there is no such page (a draft without pages yet),
// on a new last page with that key.
export const addSurveyQuestion = (pages: StoredSurveyPage[], pageKey: string, question: SurveyQuestion): StoredSurveyPage[] => {
	if (!pages.some((page) => page.key === pageKey)) {
		return [
			...pages,
			{
				key: pageKey,
				title: '',
				questions: [question],
			},
		];
	}

	return pages.map((page) => (page.key === pageKey
		? {
			...page,
			questions: [...page.questions, question],
		}
		: page));
};

// Adds a follow-up question under the question with this key, after the ones it has.
export const addSurveyFollowUp = (pages: StoredSurveyPage[], questionKey: string, followUp: SurveyFollowUp): StoredSurveyPage[] => changeQuestionByKey(pages, questionKey, (question) => ({
	...question,
	followUps: [...question.followUps, followUp],
}));

// Moves a question one place up or down. Past the top of its page it goes to the end of the page before, past the
// bottom to the start of the page after; the first and the last question of the survey stay where they are.
const moveSurveyQuestion = (pages: StoredSurveyPage[], questionKey: string, step: SurveyStep): StoredSurveyPage[] => {
	const pagePlace = pages.findIndex((page) => page.questions.some((question) => question.key === questionKey));
	const page = pages[pagePlace];

	if (!page) {
		return pages;
	}

	const place = page.questions.findIndex((question) => question.key === questionKey);
	const question = page.questions[place] as SurveyQuestion;
	const neighbour = page.questions[place + step];

	if (neighbour) {
		return pages.with(pagePlace, {
			...page,
			questions: page.questions.with(place, neighbour).with(place + step, question),
		});
	}

	const otherPage = pages[pagePlace + step];

	if (!otherPage) {
		return pages;
	}

	const otherQuestions = step === -1 ? [...otherPage.questions, question] : [question, ...otherPage.questions];

	return pages
		.with(pagePlace, {
			...page,
			questions: page.questions.toSpliced(place, 1),
		})
		.with(pagePlace + step, {
			...otherPage,
			questions: otherQuestions,
		});
};

// Takes a question away, with its follow-up questions. Its page stays, also when it is left without questions.
const removeSurveyQuestion = (pages: StoredSurveyPage[], questionKey: string): StoredSurveyPage[] => pages.map((page) => ({
	...page,
	questions: page.questions.filter((question) => question.key !== questionKey),
}));

// Adds an empty page after the page with this key, or at the end when there is none.
export const addSurveyPage = (pages: StoredSurveyPage[], afterPageKey: string | undefined, pageKey: string): StoredSurveyPage[] => {
	const place = pages.findIndex((page) => page.key === afterPageKey);
	const page: StoredSurveyPage = {
		key: pageKey,
		title: '',
		questions: [],
	};

	return place === -1 ? [...pages, page] : pages.toSpliced(place + 1, 0, page);
};

// Gives a page its name ("Over jou"), which may stay empty.
export const renameSurveyPage = (pages: StoredSurveyPage[], pageKey: string, title: string): StoredSurveyPage[] => pages.map((page) => (page.key === pageKey
	? {
		...page,
		title,
	}
	: page));

// Swaps a page with the one before it or after it.
const moveSurveyPage = (pages: StoredSurveyPage[], pageKey: string, step: SurveyStep): StoredSurveyPage[] => {
	const place = pages.findIndex((page) => page.key === pageKey);
	const page = pages[place];
	const neighbour = pages[place + step];

	if (!page || !neighbour) {
		return pages;
	}

	return pages.with(place, neighbour).with(place + step, page);
};

// Takes a page away, with its questions.
const removeSurveyPage = (pages: StoredSurveyPage[], pageKey: string): StoredSurveyPage[] => pages.filter((page) => page.key !== pageKey);

// The ⋯ menu of a question: "Eerder" and "Later" (not past the first or the last question of the survey) and
// "Verwijderen", which takes its follow-up questions with it.
export const buildQuestionMenuItems = (pages: StoredSurveyPage[], questionKey: string, onPagesChange: SurveyPagesChange): MenuItem[] => {
	const keys = pages.flatMap((page) => page.questions.map((question) => question.key));

	return [
		{
			label: 'Eerder',
			icon: 'arrow-up',
			disabled: keys[0] === questionKey,
			onClick: () => onPagesChange((current) => moveSurveyQuestion(current, questionKey, -1)),
		},
		{
			label: 'Later',
			icon: 'arrow-down',
			disabled: keys.at(-1) === questionKey,
			onClick: () => onPagesChange((current) => moveSurveyQuestion(current, questionKey, 1)),
		},
		{
			label: 'Verwijderen',
			icon: 'trash',
			isDanger: true,
			onClick: () => onPagesChange((current) => removeSurveyQuestion(current, questionKey)),
		},
	];
};

// The ⋯ menu of a page: "Eerder" and "Later" (not past the first or the last page) and "Verwijderen", which takes its
// questions with it.
export const buildPageMenuItems = (pages: StoredSurveyPage[], pageKey: string, onPagesChange: SurveyPagesChange): MenuItem[] => [
	{
		label: 'Eerder',
		icon: 'arrow-left',
		disabled: pages[0]?.key === pageKey,
		onClick: () => onPagesChange((current) => moveSurveyPage(current, pageKey, -1)),
	},
	{
		label: 'Later',
		icon: 'arrow-right',
		disabled: pages.at(-1)?.key === pageKey,
		onClick: () => onPagesChange((current) => moveSurveyPage(current, pageKey, 1)),
	},
	{
		label: 'Verwijderen',
		icon: 'trash',
		isDanger: true,
		onClick: () => onPagesChange((current) => removeSurveyPage(current, pageKey)),
	},
];
