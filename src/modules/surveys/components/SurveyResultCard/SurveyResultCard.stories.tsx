// Storybook stories for SurveyResultCard: a score with its average and bars and the answers to its follow-up question
// under it (Default), a yes-or-no question beside who skipped the next page for it (YesNo), and an open question with its
// first answers in a grid, the link to all of them and a yes-or-no follow-up question (OpenQuestion). Every page with
// its questions' results is shared with the stories of the pdf.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import { NUMBERS, OPEN_ANSWERS, PAGES, SURVEY, toResult } from '@/modules/surveys/surveysStoryData';

import SurveyResultCard from './SurveyResultCard';

// The questions of the survey by key.
const QUESTIONS_BY_KEY = new Map(PAGES.flatMap((page) => page.questions.map((question) => [question.key, question])));

const meta: Meta<typeof SurveyResultCard> = {
	title: 'Dashboard/Surveys/SurveyResultCard',
	component: SurveyResultCard,
	parameters: {
		layout: 'padded',
		column: 6,
		docs: {
			description: {
				component: 'The results of one question of a survey in a card: its number, title and kind with how many answered it; its chart, or the first open answers with a link to all of them; and under it each follow-up question with its own small chart or first answers. A yes-or-no question a later page\'s rule looks at says who that rule sent past the page. With `onFilter`, a question with one choice gets "Alleen …" on its bars.',
			},
		},
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('stand-score') as SurveyQuestion),
		onFilter: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResultCard>;

export const Default: Story = {};

export const YesNo: Story = {
	parameters: {
		column: 12,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('at-stand') as SurveyQuestion),
	},
};

export const OpenQuestion: Story = {
	parameters: {
		column: 12,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('anything-else') as SurveyQuestion),
	},
};
