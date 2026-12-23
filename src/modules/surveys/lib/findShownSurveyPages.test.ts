// Tests for the rules of a survey's pages, with the cases of the pgTAP tests of their SQL twins
// (supabase/tests/surveys.test.sql): the table of conditions, and which pages and follow-up questions show after Ja and
// after Nee. A case that changes here changes there too, so the browser and the
// database keep deciding the same.

import { describe, expect, it } from 'vitest';

import type { SurveyAnswer, SurveyShowWhen } from '@/modules/surveys/lib/surveyPages';
import { TEST_SURVEY_PAGES } from '@/modules/surveys/lib/surveyTestPages';

import {
	areSurveyConditionsMet,
	findShownSurveyPages,
	isSurveyAnswerGiven,
	isSurveyConditionMet,
} from './findShownSurveyPages';

describe('isSurveyConditionMet', () => {
	// The table of the pgTAP test, in its order: the answer (null for none), the condition, and whether it holds.
	it.each<[number, SurveyAnswer | null, SurveyShowWhen, boolean]>([
		[1, 2, { operator: 'is', values: [1, 2] }, true],
		[2, 3, { operator: 'is', values: [1, 2] }, false],
		[3, null, { operator: 'is', values: [1] }, false],
		[4, [0, 2], { operator: 'is', values: [2] }, true],
		[5, [0, 2], { operator: 'is', values: [1] }, false],
		[6, 2, { operator: 'is_not', values: [1] }, true],
		[7, 1, { operator: 'is_not', values: [1] }, false],
		[8, null, { operator: 'is_not', values: [1] }, false],
		[9, [0, 2], { operator: 'is_not', values: [1] }, true],
		[10, 'tekst', { operator: 'filled', values: [] }, true],
		[11, null, { operator: 'filled', values: [] }, false],
		[12, null, { operator: 'empty', values: [] }, true],
		[13, 0, { operator: 'empty', values: [] }, false],
	])('case %i', (_place, answer, condition, isMet) => {
		expect(isSurveyConditionMet(answer, condition)).toBe(isMet);
	});

	it('reads an empty list and text of only spaces as no answer, as submit_survey_response() leaves them out', () => {
		expect(isSurveyConditionMet([], { operator: 'filled', values: [] })).toBe(false);
		expect(isSurveyConditionMet('   ', { operator: 'empty', values: [] })).toBe(true);
		expect(isSurveyConditionMet(undefined, { operator: 'is_not', values: [1] })).toBe(false);
		expect(isSurveyAnswerGiven(' Een idee ')).toBe(true);
	});
});

describe('areSurveyConditionsMet', () => {
	it('holds when every condition holds, and with none', () => {
		const conditions = [
			{
				questionKey: 'q-yes',
				operator: 'is' as const,
				values: [0],
			},
			{
				questionKey: 'q-open',
				operator: 'filled' as const,
				values: [],
			},
		];

		expect(areSurveyConditionsMet({ 'q-yes': 0, 'q-open': 'Een idee' }, conditions)).toBe(true);
		expect(areSurveyConditionsMet({ 'q-yes': 0 }, conditions)).toBe(false);
		expect(areSurveyConditionsMet({}, undefined)).toBe(true);
	});
});

describe('findShownSurveyPages', () => {
	it('after Ja every page shows, and a 2 opens its follow-up question', () => {
		const shown = findShownSurveyPages(TEST_SURVEY_PAGES, {
			'q-single': 1,
			'q-yes': 0,
			'q-rating': 2,
		});

		expect(shown.map((row) => row.question.key)).toEqual(['q-single', 'q-yes', 'q-rating', 'f-better', 'q-multiple', 'q-list', 'q-open']);
	});

	it('after Nee the rule skips to page 4, an answer on a page that did not show counts for nothing, and "Iets anders" opens its follow-up question', () => {
		const shown = findShownSurveyPages(TEST_SURVEY_PAGES, {
			'q-single': 3,
			'q-yes': 1,
			'q-rating': 2,
		});

		expect(shown.map((row) => `${row.pageKey} ${row.question.key}`)).toEqual(['p1 q-single', 'p1 f-why', 'p1 q-yes', 'p4 q-open']);
	});
});
