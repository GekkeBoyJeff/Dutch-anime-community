// What: the survey of the pgTAP tests of the surveys (pg_temp.pages() in supabase/tests/surveys.test.sql), written once
// in TypeScript for the Vitest tests of the SQL functions' TypeScript twins.
// Why: the browser and the database must decide the same, so the Vitest tests take the cases of the pgTAP tests, on the
// same survey; one copy here keeps every test file on that survey.
// Use: const pages = structuredClone(TEST_SURVEY_PAGES); findSurveyProblems(pages);

import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';

// The survey of the pgTAP tests, on four pages:
//   1  one choice with "Iets anders" (whose follow-up asks "Wat dan?"), and yes or no;
//   2  only when the answer on page 1 is Ja, else on to page 4: a score up to 10 (whose follow-up asks what can be
//      better after a 1 or a 2), and several choices, at most two;
//   3  a list, not required;
//   4  an open question of at most 20 characters, not required.
export const TEST_SURVEY_PAGES: StoredSurveyPage[] = [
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
