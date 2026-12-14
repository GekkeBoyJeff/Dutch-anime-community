// Storybook stories for SurveyAnswersPage: every answer to the open question "Nog iets kwijt?", eight at a time with
// "Meer laden" (Default), a survey that does not exist (Missing), and the page when loading fails (Failed). Mock Service
// Worker answers the survey with its pages, its numbers, and the answers page by page with the search.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import {
	NUMBERS,
	OPEN_ANSWER_PAGES,
	OPEN_QUESTION,
	SURVEY,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyAnswersPage from './SurveyAnswersPage';

const meta: Meta<typeof SurveyAnswersPage> = {
	title: 'Dashboard/Surveys/SurveyAnswersPage',
	component: SurveyAnswersPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/enquete/antwoorden/',
				query: {
					id: '12',
					vraag: OPEN_QUESTION.key,
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
			OPEN_ANSWER_PAGES,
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
					vraag: OPEN_QUESTION.key,
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
			OPEN_ANSWER_PAGES,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
