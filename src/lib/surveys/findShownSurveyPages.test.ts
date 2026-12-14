// Tests for the rules of a survey's pages, with the cases of the pgTAP tests of their SQL twins
// (supabase/tests/surveys.test.sql): the answers a question can have, the table of conditions, and which pages and
// follow-up questions show after Ja and after Nee. A case that changes here changes there too, so the browser and the
// database keep deciding the same.

import { describe, expect, it } from 'vitest';

import type { StoredSurveyPage, SurveyAnswer, SurveyQuestion, SurveyShowWhen } from '@/lib/surveys/surveyPages';

import {
	areSurveyConditionsMet,
	findShownSurveyPages,
	isSurveyAnswerGiven,
	isSurveyConditionMet,
	listSurveyAnswerPlaces,
} from './findShownSurveyPages';

// The survey of the pgTAP tests, on four pages:
//   1  one choice with "Iets anders" (whose follow-up asks "Wat dan?"), and yes or no;
//   2  only when the answer on page 1 is Ja, else on to page 4: a score up to 10 (whose follow-up asks what can be
//      better after a 1 or a 2), and several choices, at most two;
//   3  a list, not required;
//   4  an open question of at most 20 characters, not required.
const PAGES: StoredSurveyPage[] = [
	{
		key: 'p1',
		title: 'Jij',
		questions: [
			{
				key: 'q-single',
				kind: 'single',
				title: 'Welke meetup?',
				isRequired: true,
				items: ['Spelletjesmiddag', 'Karaoke', 'Picknick'],
				hasOther: true,
				followUps: [
					{
						key: 'f-why',
						kind: 'open',
						title: 'Wat dan?',
						isRequired: true,
						items: [],
						showWhen: {
							operator: 'is',
							values: [3],
						},
					},
				],
			},
			{
				key: 'q-yes',
				kind: 'yes_no',
				title: 'Kom je weer?',
				isRequired: true,
				items: ['Ja', 'Nee'],
				followUps: [],
			},
		],
	},
	{
		key: 'p2',
		title: 'De meetup',
		rule: {
			conditions: [
				{
					questionKey: 'q-yes',
					operator: 'is',
					values: [0],
				},
			],
			otherwisePageKey: 'p4',
		},
		questions: [
			{
				key: 'q-rating',
				kind: 'rating',
				title: 'Hoe was het?',
				isRequired: true,
				items: [],
				scaleMax: 10,
				followUps: [
					{
						key: 'f-better',
						kind: 'open',
						title: 'Wat kan beter?',
						isRequired: true,
						items: [],
						showWhen: {
							operator: 'is',
							values: [1, 2],
						},
					},
				],
			},
			{
				key: 'q-multiple',
				kind: 'multiple',
				title: 'Welke dagen?',
				isRequired: true,
				items: ['Vrijdag', 'Zaterdag', 'Zondag'],
				maxChoices: 2,
				followUps: [],
			},
		],
	},
	{
		key: 'p3',
		title: 'Waar',
		questions: [
			{
				key: 'q-list',
				kind: 'list',
				title: 'Welke provincie?',
				isRequired: false,
				items: ['Groningen', 'Utrecht', 'Limburg'],
				hasSearch: true,
				followUps: [],
			},
		],
	},
	{
		key: 'p4',
		title: 'Tot slot',
		questions: [
			{
				key: 'q-open',
				kind: 'open',
				title: 'Nog een idee?',
				isRequired: false,
				items: [],
				maxLength: 20,
				followUps: [],
			},
		],
	},
];

describe('listSurveyAnswerPlaces', () => {
	// The table of the pgTAP test, in its order: the question, and the answers it can have.
	it.each<[string, SurveyQuestion, number[]]>([
		[
			'one choice, with "Iets anders" last',
			{
				key: 'single',
				kind: 'single',
				title: 'Een keuze',
				isRequired: true,
				items: ['Ja', 'Nee', 'Misschien'],
				hasOther: true,
				followUps: [],
			},
			[0, 1, 2, 3],
		],
		[
			'several choices',
			{
				key: 'multiple',
				kind: 'multiple',
				title: 'Meer keuzes',
				isRequired: true,
				items: ['Vrijdag', 'Zaterdag'],
				followUps: [],
			},
			[0, 1],
		],
		[
			'a score up to 10',
			{
				key: 'rating',
				kind: 'rating',
				title: 'Een cijfer',
				isRequired: true,
				items: [],
				scaleMax: 10,
				followUps: [],
			},
			[1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
		],
		[
			'an open question has none',
			{
				key: 'open',
				kind: 'open',
				title: 'Een open vraag',
				isRequired: true,
				items: [],
				maxLength: 20,
				followUps: [],
			},
			[],
		],
	])('%s', (_case, question, places) => {
		expect(listSurveyAnswerPlaces(question)).toEqual(places);
	});
});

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
		const shown = findShownSurveyPages(PAGES, {
			'q-single': 1,
			'q-yes': 0,
			'q-rating': 2,
		});

		expect(shown.map((row) => row.question.key)).toEqual(['q-single', 'q-yes', 'q-rating', 'f-better', 'q-multiple', 'q-list', 'q-open']);
	});

	it('after Nee the rule skips to page 4, an answer on a page that did not show counts for nothing, and "Iets anders" opens its follow-up question', () => {
		const shown = findShownSurveyPages(PAGES, {
			'q-single': 3,
			'q-yes': 1,
			'q-rating': 2,
		});

		expect(shown.map((row) => `${row.pageKey} ${row.question.key}`)).toEqual(['p1 q-single', 'p1 f-why', 'p1 q-yes', 'p4 q-open']);
	});
});
