// Storybook stories for SurveyResultCard: a score with its average and bars and the answers to its follow-up question
// under it (Default), a yes-or-no question beside who skipped the next page for it (YesNo), and an open question with its
// first answers in a grid, the link to all of them and a yes-or-no follow-up question (OpenQuestion). Every page with
// its questions' results is shared with the stories of the pdf.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { buildSurveyAnswersUrl } from '@/lib/urls/buildSurveyUrls';
import type { SurveyResultPageItem } from '@/modules/surveys/components/SurveyResults/SurveyResults';
import { describeSurveySkip } from '@/modules/surveys/lib/describeSurveyCondition';
import { describeFillMode } from '@/modules/surveys/lib/fillModes';
import { numberSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import { NUMBERS, OPEN_ANSWERS, PAGES, SURVEY } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';

import SurveyResultCard from './SurveyResultCard';
import type { SurveyQuestionResult } from './SurveyResultCard';

// The questions of the survey by key.
const QUESTIONS_BY_KEY = new Map(PAGES.flatMap((page) => page.questions.map((question) => [question.key, question])));

// The numbers of one question or follow-up question.
const countAnswers = (key: string) => {
	const numbers = NUMBERS.questions.find((entry) => entry.key === key);

	return {
		answered: numbers?.answered ?? 0,
		counts: numbers?.counts ?? [],
	};
};

// The first answers under an open follow-up question, each with the score that opened it, as under "Wat kan beter?".
const FOLLOW_UP_ANSWERS = [
	{
		text: 'Meer plek om te zitten, na een uur lopen wil je even zitten.',
		caption: 'Gaf een 2 · Anoniem',
	},
	{
		text: 'Het was moeilijk te vinden, hang een bord hoger op.',
		caption: 'Gaf een 1 · Anoniem',
	},
];

// A question of the survey as its results show it, the way loadQuestionResults builds it from survey_results() and
// survey_open_answers().
const toResult = (question: SurveyQuestion): SurveyQuestionResult => {
	const page = PAGES.find((each) => each.questions.includes(question));

	return {
		answersUrl: buildSurveyAnswersUrl(SURVEY.id, question.key),
		number: numberSurveyQuestions(PAGES).get(question.key) ?? 0,
		question,
		shownTo: NUMBERS.pages.find((each) => each.key === page?.key)?.people ?? 0,
		...countAnswers(question.key),
		firstAnswers: question.kind === 'open'
			? OPEN_ANSWERS.slice(0, 6).map((answer) => ({
				text: answer.text,
				caption: describeFillMode(answer.mode, answer.name),
			}))
			: [],
		followUps: question.followUps.map((followUp) => ({
			question: followUp,
			...countAnswers(followUp.key),
			firstAnswers: followUp.kind === 'open' ? FOLLOW_UP_ANSWERS : [],
			answersUrl: buildSurveyAnswersUrl(SURVEY.id, followUp.key),
		})),
		skip: describeSurveySkip(PAGES, question, countAnswers(question.key).counts),
	};
};

// Every page of the survey with how many it showed to and its questions' results, as loadQuestionResults gives them.
export const RESULT_PAGES: SurveyResultPageItem[] = PAGES.map((page, place) => ({
	page,
	place,
	people: NUMBERS.pages.find((each) => each.key === page.key)?.people ?? 0,
	results: page.questions.map(toResult),
}));

const meta: Meta<typeof SurveyResultCard> = {
	title: 'Dashboard/Surveys/SurveyResultCard',
	component: SurveyResultCard,
	// The pages with their results are shared data, not a story: the stories of the pdf show them too.
	excludeStories: ['RESULT_PAGES'],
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
