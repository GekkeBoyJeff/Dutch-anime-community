// Storybook stories for ConSurvey: the survey after a con on its "Enquête" page, with how many answered of who was
// scanned, the share of the first choice of its single-choice question, and a card per other question with its chart
// or first open answers and its follow-up questions (Default), a con without a sent survey (Missing), and the page
// when loading fails (Failed). Mock Service Worker answers the con's survey with its pages, the scans, the numbers and
// the first answers to each open question.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { OPEN_ANSWER_PAGES } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';
import { NUMBERS, SURVEY } from '@/modules/surveys/surveysStoryData';

import ConSurvey from './ConSurvey';

// The survey about the con, as the surveys table gives it with .maybeSingle(): a list with one row.
export const CON_SURVEY = [
	{
		...SURVEY,
		title: 'Hoe was Animecon?',
		event_id: 3,
	},
];

// Who was scanned at the stand during the con: three scans of two different members.
const SCANS = [
	{ member_id: 2 },
	{ member_id: 3 },
	{ member_id: 2 },
];

// What the con's survey page asks: the survey with its pages, who was scanned, its numbers and the first open answers.
export const CON_SURVEY_ANSWERS = [
	http.get('*/rest/v1/surveys', () => HttpResponse.json(CON_SURVEY)),
	http.get('*/rest/v1/scans', () => HttpResponse.json(SCANS)),
	http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
	OPEN_ANSWER_PAGES,
];

const meta: Meta<typeof ConSurvey> = {
	title: 'Dashboard/Surveys/ConSurvey',
	component: ConSurvey,
	// The survey and its answers are shared data, not stories: "Na afloop" and the con's page show the same survey.
	excludeStories: ['CON_SURVEY', 'CON_SURVEY_ANSWERS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/evenement/',
				query: {
					id: '3',
					deel: 'enquete',
				},
			},
		},
		msw: CON_SURVEY_ANSWERS,
		docs: {
			description: {
				component: 'The survey after a con, on the con\'s own "Enquête" page, with the survey\'s own header: how many answered of who was scanned, the share of the first answer of the first choice questions, then a card per question with its chart or first open answers and its follow-up questions. The same survey is under "Inhoud" too.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		eventId: 3,
		eventName: 'Animecon',
	},
};

export default meta;

type Story = StoryObj<typeof ConSurvey>;

export const Default: Story = {};

export const Missing: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
			http.get('*/rest/v1/scans', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
