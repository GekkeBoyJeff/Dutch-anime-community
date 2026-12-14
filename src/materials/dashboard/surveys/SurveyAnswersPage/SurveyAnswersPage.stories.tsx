// Storybook stories for SurveyAnswersPage: every answer to the open question "Wat kunnen we beter doen?", eight at a
// time with "Meer laden" (Default), a survey that does not exist (Missing), and the page when loading fails (Failed).
// Mock Service Worker answers the survey with its pages, its numbers, and the answers page by page.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import {
	NUMBERS,
	OPEN_ANSWERS,
	SURVEY,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyAnswersPage from './SurveyAnswersPage';

// What survey_open_answers() asks for: from which place, how many, and the searched text.
type OpenAnswersRequest = {
	skip: number;
	size: number;
	search: string;
};

// One page of answers from where the list asks (skip, size), holding the searched text in any case, with how many
// there are in all, as survey_open_answers() gives them.
export const ANSWER_PAGES = [
	http.post('*/rest/v1/rpc/survey_open_answers', async ({ request }) => {
		const { skip, size, search } = await request.json() as OpenAnswersRequest;
		const matching = OPEN_ANSWERS.filter((answer) => answer.text.toLowerCase().includes(search.trim().toLowerCase()));

		return HttpResponse.json({
			total: matching.length,
			answers: matching.slice(skip, skip + size),
		});
	}),
];

const meta: Meta<typeof SurveyAnswersPage> = {
	title: 'Dashboard/Surveys/SurveyAnswersPage',
	component: SurveyAnswersPage,
	// ANSWER_PAGES is shared data, not a story: SurveyOpenAnswerList answers with it too.
	excludeStories: ['ANSWER_PAGES'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/enquete/antwoorden/',
				query: {
					id: '12',
					vraag: 'better',
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
			...ANSWER_PAGES,
		],
		docs: {
			description: {
				component: 'Every answer to one open question of a survey, where "Alle 88" under its first answers leads: eight at a time, with a search. The answers show without names; who answered is on the "Wie" tab.',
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
					vraag: 'better',
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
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
