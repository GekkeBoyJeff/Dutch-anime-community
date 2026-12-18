// Tests for the answers a question can have (listSurveyAnswers), with the cases of the pgTAP test of its SQL twin,
// list_survey_answer_places() (supabase/tests/surveys.test.sql), so the fill-in page offers exactly the answers the
// database takes.

import { describe, expect, it } from 'vitest';

import type { SurveyQuestion } from '@/modules/surveys/lib/surveyPages';

import { listSurveyAnswers } from './surveyPages';

describe('listSurveyAnswers', () => {
	// The table of the pgTAP test, in its order: the question, and the places of the answers it can have.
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
		expect(listSurveyAnswers(question).map((answer) => answer.place)).toEqual(places);
	});

	// Here only, not in the database: the editor shows a score without its highest as 1 to 5, where
	// list_survey_answer_places() gives none. find_survey_problem() refuses to send such a survey ("is not a score up to
	// 5 or 10"), so a survey anyone can fill in always says 5 or 10.
	it('reads a score without its highest as 1 to 5', () => {
		const answers = listSurveyAnswers({
			key: 'rating',
			kind: 'rating',
			title: 'Een cijfer',
			isRequired: true,
			items: [],
			followUps: [],
		});

		expect(answers.map((answer) => answer.place)).toEqual([1, 2, 3, 4, 5]);
	});

	it('calls "Iets anders" by its words, after the choices', () => {
		const answers = listSurveyAnswers({
			key: 'single',
			kind: 'single',
			title: 'Een keuze',
			isRequired: true,
			items: ['Ja', 'Nee'],
			hasOther: true,
			followUps: [],
		});

		expect(answers.map((answer) => answer.word)).toEqual(['Ja', 'Nee', 'Iets anders']);
	});
});
