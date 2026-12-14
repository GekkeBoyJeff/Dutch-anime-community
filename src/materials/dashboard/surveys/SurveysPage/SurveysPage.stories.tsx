// Storybook stories for SurveysPage: "Inhoud › Enquêtes" with a survey that runs, a draft and one that closed (Default),
// without any survey (Empty), and the page when loading fails (Failed). Mock Service Worker answers the surveys.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { DRAFT_SURVEY, SURVEY } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveysPage from './SurveysPage';

// Every survey, newest first, as the surveys table gives them; the last one's closing day is over, so it reads
// "Gesloten".
const SURVEYS = [
	DRAFT_SURVEY,
	SURVEY,
	{
		...SURVEY,
		id: 9,
		title: 'Hoe was Animecon?',
		closes_on: '2026-06-30',
		response_count: 143,
		event_id: 3,
		created_at: '2026-06-15T10:00:00Z',
		sent_at: '2026-06-16T10:00:00Z',
	},
];

const meta: Meta<typeof SurveysPage> = {
	title: 'Dashboard/Surveys/SurveysPage',
	component: SurveysPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/',
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json(SURVEYS)),
		],
		docs: {
			description: {
				component: '"Inhoud › Enquêtes": every survey with its status, how many answered and when it closes. A row opens the survey; "Nieuwe enquête" asks for a copy of an earlier survey or a blank one, makes it and opens it. The surveys after a con are listed here too.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveysPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
