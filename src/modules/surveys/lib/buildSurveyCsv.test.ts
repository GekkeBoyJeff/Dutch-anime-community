// Tests for one answer as the text of a csv cell (formatSurveyAnswer): every kind of answer, "Iets anders" included, in
// the words the results give it, so the csv of a survey says what was answered.

import { describe, expect, it } from 'vitest';

import type { SurveyAnswer, SurveyAsked } from '@/modules/surveys/lib/surveyPages';

import { formatSurveyAnswer } from './buildSurveyCsv';

// Several choices with "Iets anders" after the last.
const CHOICES: SurveyAsked = {
	key: 'stand-done',
	kind: 'multiple',
	title: 'Wat heb je gedaan?',
	isRequired: false,
	items: ['De fotobooth', 'Pictionary', 'Merch gekocht'],
	hasOther: true,
	followUps: [],
};

// A score up to 5.
const SCORE: SurveyAsked = {
	key: 'stand-score',
	kind: 'rating',
	title: 'Hoe vond je de stand?',
	isRequired: true,
	items: [],
	scaleMax: 5,
	followUps: [],
};

describe('formatSurveyAnswer', () => {
	it.each<[string, SurveyAsked, SurveyAnswer | undefined, string]>([
		['one choice', { ...CHOICES, kind: 'single' }, 1, 'Pictionary'],
		['"Iets anders", one place after the last choice', { ...CHOICES, kind: 'single' }, 3, 'Iets anders'],
		['the ticked choices, "Iets anders" included', CHOICES, [0, 3], 'De fotobooth, Iets anders'],
		['a score', SCORE, 4, '4'],
		['an open answer as written', { ...SCORE, kind: 'open' }, 'Meer plek om te zitten.', 'Meer plek om te zitten.'],
		['no answer', CHOICES, undefined, ''],
	])('%s', (_, asked, answer, cell) => {
		expect(formatSurveyAnswer(asked, answer)).toBe(cell);
	});
});
