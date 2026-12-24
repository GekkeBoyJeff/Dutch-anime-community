import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { SurveyNumbers } from '@/modules/surveys/data/surveys';
import { OPEN_ANSWER_PAGES } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';
import { NUMBERS, OPEN_QUESTION, SURVEY } from '@/modules/surveys/surveysStoryData';

import SurveyAnswersPage from './SurveyAnswersPage';

// What survey_results() gives for who said Nee on "Kom je volgend jaar weer?" and answered "Wat kan beter?": six
// answers, two after a 1 and four after a 2, as the answers' handler narrows them.
const FILTERED_NUMBERS: SurveyNumbers = {
	...NUMBERS,
	questions: [
		{
			key: 'stand-score',
			answered: 6,
			counts: [2, 4, 0, 0, 0],
		},
		{
			key: 'stand-better',
			answered: 6,
			counts: [],
		},
	],
};

const meta: Meta<typeof SurveyAnswersPage> = {
	title: 'Dashboard/Surveys/SurveyAnswersPage',
	component: SurveyAnswersPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/enquete/antwoorden/',
				query: {
					id: '12',
					vraag: 'stand-better',
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
			OPEN_ANSWER_PAGES,
		],
		docs: {
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyAnswersPage>;

export const Default: Story = {};

export const OpenQuestion: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '12',
					vraag: OPEN_QUESTION.key,
				},
			},
		},
	},
};

export const Filtered: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '12',
					vraag: 'stand-better',
					filter: 'come-again:is:2',
				},
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
			http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(FILTERED_NUMBERS)),
			OPEN_ANSWER_PAGES,
		],
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '99',
					vraag: 'stand-better',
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
