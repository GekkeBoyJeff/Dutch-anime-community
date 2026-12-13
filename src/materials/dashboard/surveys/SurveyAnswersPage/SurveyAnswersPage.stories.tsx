// Storybook stories for SurveyAnswersPage: every answer to the open question "Wat kunnen we beter doen?", eight at a
// time with "Meer laden" (Default), a survey that does not exist (Missing), and the page when loading fails (Failed).
// Mock Service Worker answers the survey, its questions and numbers, how many answers have an idea, and the answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import {
	NUMBERS,
	OPEN_ANSWERS,
	QUESTIONS,
	SURVEY,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyAnswersPage from './SurveyAnswersPage';

// The answers that say more than a plain no, as the database picks them for "Met een idee", and how many there are.
const IDEAS = OPEN_ANSWERS.filter((answer) => answer.text_answer !== 'Nee');
export const IDEA_COUNT = IDEAS.length;

// A browser shows a script the header content-range of an answer from another address only when the answer names it in
// access-control-expose-headers, as Supabase does.
const exposeCount = (contentRange: string) => ({
	'content-range': contentRange,
	'access-control-expose-headers': 'content-range',
});

// One page of answers, from where the list asks (offset, limit), with how many there are in all in content-range
// ("0-7/12"), only the ideas when "Met een idee" asks for them (text_answer=not.imatch…); and the count alone for "Met
// een idee" (a HEAD request).
export const ANSWER_PAGES = [
	http.get('*/rest/v1/survey_answers', ({ request }) => {
		const params = new URL(request.url).searchParams;
		const isIdeaFilter = params.getAll('text_answer').some((filter) => filter.startsWith('not.imatch'));
		const answers = isIdeaFilter ? IDEAS : OPEN_ANSWERS;
		const from = Number(params.get('offset') ?? 0);
		const page = answers.slice(from, from + Number(params.get('limit') ?? answers.length));

		return HttpResponse.json(page, { headers: exposeCount(`${from}-${from + page.length - 1}/${answers.length}`) });
	}),
	http.head('*/rest/v1/survey_answers', () => new HttpResponse(null, { headers: exposeCount(`*/${IDEA_COUNT}`) })),
];

const meta: Meta<typeof SurveyAnswersPage> = {
	title: 'Dashboard/Surveys/SurveyAnswersPage',
	component: SurveyAnswersPage,
	// IDEA_COUNT and ANSWER_PAGES are shared data, not stories: SurveyOpenAnswerList answers with them too.
	excludeStories: ['IDEA_COUNT', 'ANSWER_PAGES'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/enquete/antwoorden/',
				query: {
					id: '12',
					vraag: '34',
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json(QUESTIONS)),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
			...ANSWER_PAGES,
		],
		docs: {
			description: {
				component: 'Every answer to one open question of a survey, where "Alle 88" under its first answers leads: eight at a time, with a search and the filter "Met een idee". The answers show without names; who answered is on the "Wie" tab.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyAnswersPage>;

export const Default: Story = {};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '99',
					vraag: '1',
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
			...ANSWER_PAGES,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
