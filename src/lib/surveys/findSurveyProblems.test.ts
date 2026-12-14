// Tests for what stops a survey from being sent (findSurveyProblems), with the cases of the pgTAP tests of its SQL twin,
// private.find_survey_problem() (supabase/tests/surveys.test.sql, "What is wrong with a survey"), in their order and on
// the same survey: the first problem found is the one the database refuses with, named by the words it uses there. A
// case that changes here changes there too. Six cases there are about JSON that the types of surveyPages.ts rule out (a
// page that is text, the kind "slider", "ja" for true or false twice, a choice that is a number, a follow-up question
// with follow-up questions of its own), so they are not here.

import { describe, expect, it } from 'vitest';

import type { StoredSurveyPage, SurveyQuestion } from '@/lib/surveys/surveyPages';
import { TEST_SURVEY_PAGES } from '@/lib/surveys/surveyTestPages';

import { describeSurveyProblems, findSurveyProblems, isSurveyRuleProblem } from './findSurveyProblems';
import type { SurveyProblem } from './findSurveyProblems';

// The test survey with one change, as the pgTAP test makes it with jsonb_set().
const changePages = (change: (pages: StoredSurveyPage[]) => void): StoredSurveyPage[] => {
	const pages = structuredClone(TEST_SURVEY_PAGES);

	change(pages);

	return pages;
};

// The page at a place, from 0, and the question at a place on it.
const getPage = (pages: StoredSurveyPage[], place: number): StoredSurveyPage => pages[place] as StoredSurveyPage;
const getQuestion = (pages: StoredSurveyPage[], pagePlace: number, place: number): SurveyQuestion => getPage(pages, pagePlace).questions[place] as SurveyQuestion;

describe('findSurveyProblems', () => {
	it('finds nothing wrong with the test survey', () => {
		expect(findSurveyProblems(TEST_SURVEY_PAGES)).toEqual([]);
	});

	// The cases of the pgTAP test, in its order: the database's words, the pages, and the first problem found.
	it.each<[string, StoredSurveyPage[], Partial<SurveyProblem>]>([
		[
			'a survey needs a question',
			[],
			{ kind: 'no-page' },
		],
		[
			'page 3 has no question',
			changePages((pages) => {
				getPage(pages, 2).questions = [];
			}),
			{
				kind: 'page-without-question',
				pageKey: 'p3',
			},
		],
		[
			'the rule of page 2 looks at a question that is not on an earlier page (its own page or a later one)',
			changePages((pages) => {
				Object.assign(getPage(pages, 1).rule?.conditions[0] ?? {}, { questionKey: 'q-list' });
			}),
			{
				kind: 'condition-question-not-earlier',
				pageKey: 'p2',
				questionKey: undefined,
				targetKey: 'q-list',
			},
		],
		[
			'the rule of page 2 looks at a question that is not on an earlier page (no longer there)',
			changePages((pages) => {
				Object.assign(getPage(pages, 1).rule?.conditions[0] ?? {}, { questionKey: 'q-gone' });
			}),
			{
				kind: 'condition-question-not-earlier',
				pageKey: 'p2',
				targetKey: 'q-gone',
			},
		],
		[
			'the rule of page 2 looks for an answer its question does not have',
			changePages((pages) => {
				Object.assign(getPage(pages, 1).rule?.conditions[0] ?? {}, { values: [2] });
			}),
			{
				kind: 'condition-answer-missing',
				pageKey: 'p2',
				targetKey: 'q-yes',
			},
		],
		[
			'the rule of page 2 leads to a page that is not after it',
			changePages((pages) => {
				Object.assign(getPage(pages, 1).rule ?? {}, { otherwisePageKey: 'p1' });
			}),
			{
				kind: 'rule-leads-back',
				pageKey: 'p2',
			},
		],
		[
			'follow-up question f-why looks for an answer its question does not have',
			changePages((pages) => {
				Object.assign(getQuestion(pages, 0, 0).followUps[0] ?? {}, {
					showWhen: {
						operator: 'is',
						values: [4],
					},
				});
			}),
			{
				kind: 'condition-answer-missing',
				pageKey: 'p1',
				questionKey: 'f-why',
				targetKey: 'q-single',
			},
		],
		[
			'follow-up question f-open compares an open answer: only filled or empty can',
			changePages((pages) => {
				getQuestion(pages, 3, 0).followUps = [
					{
						key: 'f-open',
						kind: 'open',
						title: 'En?',
						isRequired: false,
						items: [],
						showWhen: {
							operator: 'is',
							values: [1],
						},
					},
				];
			}),
			{
				kind: 'condition-on-open-answer',
				pageKey: 'p4',
				questionKey: 'f-open',
				targetKey: 'q-open',
			},
		],
		[
			'question q-rating is not a score up to 5 or 10',
			changePages((pages) => {
				Object.assign(getQuestion(pages, 1, 0), { scaleMax: 7 });
			}),
			{
				kind: 'wrong-scale',
				pageKey: 'p2',
				questionKey: 'q-rating',
			},
		],
		[
			'the key q-single is used more than once',
			changePages((pages) => {
				getQuestion(pages, 2, 0).key = 'q-single';
			}),
			{
				kind: 'key-used-twice',
				text: 'De sleutel q-single staat er twee keer in',
			},
		],
		[
			'question q-multiple lets you tick a number of choices it does not have',
			changePages((pages) => {
				getQuestion(pages, 1, 1).maxChoices = 4;
			}),
			{
				kind: 'wrong-max-choices',
				questionKey: 'q-multiple',
			},
		],
		[
			'question q-yes has the wrong number of choices for its kind (yes or no has two)',
			changePages((pages) => {
				getQuestion(pages, 0, 1).items = ['Ja', 'Nee', 'Misschien'];
			}),
			{
				kind: 'wrong-choice-count',
				questionKey: 'q-yes',
			},
		],
		[
			'question q-list has the wrong number of choices for its kind (a list has at least two)',
			changePages((pages) => {
				getQuestion(pages, 2, 0).items = ['Utrecht'];
			}),
			{
				kind: 'wrong-choice-count',
				questionKey: 'q-list',
			},
		],
		[
			'a choice of question q-single is not a line of 1 to 100 characters',
			changePages((pages) => {
				getQuestion(pages, 0, 0).items[1] = 'a'.repeat(101);
			}),
			{
				kind: 'choice-not-a-line',
				questionKey: 'q-single',
			},
		],
		[
			'question q-rating cannot have "Iets anders"',
			changePages((pages) => {
				getQuestion(pages, 1, 0).hasOther = true;
			}),
			{
				kind: 'other-not-allowed',
				questionKey: 'q-rating',
			},
		],
		[
			'question q-open allows no answer of 1 to 2000 characters',
			changePages((pages) => {
				getQuestion(pages, 3, 0).maxLength = 0;
			}),
			{
				kind: 'wrong-max-length',
				questionKey: 'q-open',
			},
		],
		[
			'question q-rating has a word at an end of its score that is not a text of at most 40 characters',
			changePages((pages) => {
				getQuestion(pages, 1, 0).lowLabel = 'a'.repeat(41);
			}),
			{
				kind: 'scale-word-too-long',
				questionKey: 'q-rating',
			},
		],
	])('%s', (_case, pages, problem) => {
		expect(findSurveyProblems(pages)[0]).toMatchObject(problem);
	});
});

// Here only, for the editor: what a rule that no longer holds looks like, and the line in its bar.
describe('a rule that no longer holds', () => {
	// The question the rule of page 2 looks at, changed into an open question: its answers Ja and Nee are gone.
	const pages = changePages((changed) => {
		Object.assign(getQuestion(changed, 0, 1), {
			kind: 'open',
			items: [],
		});
	});
	const problems = findSurveyProblems(pages);

	it('says why, that the page would show to nobody, and counts as one rule', () => {
		expect(problems).toEqual([
			{
				kind: 'condition-on-open-answer',
				pageKey: 'p2',
				questionKey: undefined,
				targetKey: 'q-yes',
				text: 'Vraag 2 is nu een open vraag, dus de antwoorden waar de regel naar kijkt bestaan niet meer',
				result: 'Pagina 2 zou voor niemand verschijnen',
			},
		]);
		expect(problems.every(isSurveyRuleProblem)).toBe(true);
		expect(describeSurveyProblems(problems)).toBe('1 regel klopt niet meer');
	});

	it('gives way in the bar to a problem that is not in a rule', () => {
		const withEmptyPage = findSurveyProblems(changePages((changed) => {
			Object.assign(getQuestion(changed, 0, 1), {
				kind: 'open',
				items: [],
			});
			getPage(changed, 2).questions = [];
		}));

		expect(describeSurveyProblems(withEmptyPage)).toBe('Pagina 3 heeft nog geen vraag');
	});
});
