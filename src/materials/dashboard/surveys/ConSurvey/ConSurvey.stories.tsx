// Storybook stories for ConSurvey: the survey after a con on its "Enquête" page, with how many answered of who was
// scanned, the share of the first choice of its single-choice question, and the cards of the other questions (Default),
// a con without a sent survey (Missing), and the page when loading fails (Failed). Mock Service Worker answers the
// con's survey, the scans, the questions, the numbers and the first open answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import {
	FIRST_ANSWERS,
	NUMBERS,
	QUESTIONS,
	SURVEY,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import ConSurvey from './ConSurvey';

// The survey about the con, as the surveys table gives it with .maybeSingle(): a list with one row.
const CON_SURVEY = [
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

const meta: Meta<typeof ConSurvey> = {
	title: 'Dashboard/Surveys/ConSurvey',
	component: ConSurvey,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/evenement/',
				query: {
					id: '3',
					deel: 'enquete',
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json(CON_SURVEY)),
			http.get('*/rest/v1/scans', () => HttpResponse.json(SCANS)),
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json(QUESTIONS)),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
			http.get('*/rest/v1/survey_answers', () => HttpResponse.json(FIRST_ANSWERS)),
		],
		docs: {
			description: {
				component: 'The survey after a con, on the con\'s own "Enquête" page, with the survey\'s own header: how many answered of who was scanned, the share of the first answer of the first choice questions, then the bars and the first open answers. The same survey is under "Inhoud" too.',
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
		conUrl: '/dashboard/evenementen/evenement/?id=3',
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
