// Storybook stories for SurveyResultCard: a choice question with its bars (Default), and an open question with its
// first answers and the link to all of them (OpenQuestion).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { SurveyQuestion } from '@/lib/surveys/surveyPages';
import {
	CHOICE_QUESTION,
	FIRST_ANSWERS,
	NUMBERS,
	OPEN_QUESTION,
	SURVEY,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyResultCard from './SurveyResultCard';
import type { SurveyQuestionResult } from './SurveyResultCard';

// A question of the survey as its results show it, the way loadQuestionResults builds it: its numbers from
// survey_results() and, for an open question, its first answers from survey_open_answers().
const toResult = (question: SurveyQuestion): SurveyQuestionResult => {
	const numbers = NUMBERS.questions.find((entry) => entry.key === question.key);

	return {
		surveyId: SURVEY.id,
		question,
		answered: numbers?.answered ?? 0,
		counts: numbers?.counts ?? [],
		firstAnswers: question.kind === 'open' ? FIRST_ANSWERS.answers.map((answer) => answer.text) : [],
	};
};

const meta: Meta<typeof SurveyResultCard> = {
	title: 'Dashboard/Surveys/SurveyResultCard',
	component: SurveyResultCard,
	parameters: {
		layout: 'padded',
		column: 7,
		docs: {
			description: {
				component: 'The results of one question of a survey in a card: the first answers of an open question with a link to all of them, or the bars of a choice or a rating.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResultCard>;

export const Default: Story = {
	args: {
		result: toResult(CHOICE_QUESTION),
	},
};

export const OpenQuestion: Story = {
	parameters: {
		column: 5,
	},
	args: {
		result: toResult(OPEN_QUESTION),
	},
};
