import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { SurveyNumbers } from '@/modules/surveys/data/surveys';
import { OPEN_ANSWER_PAGES, SURVEY_ANSWERS } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';
import { NUMBERS, PAGES, SURVEY } from '@/modules/surveys/surveysStoryData';

import SurveyResults from './SurveyResults';

// What survey_results() gives for the 20 who said Nee on "Kom je volgend jaar weer?".
const FILTERED_NUMBERS: SurveyNumbers = {
	...NUMBERS,
	responses: 20,
	complete: 19,
	modes: {
		anonymous: 13,
		discord_name: 5,
		account: 2,
	},
	people: [],
	pages: [
		{
			key: 'about-you',
			people: 20,
		},
		{
			key: 'the-stand',
			people: 12,
		},
		{
			key: 'next-year',
			people: 20,
		},
	],
	questions: [
		{
			key: 'at-stand',
			answered: 20,
			counts: [12, 8],
		},
		{
			key: 'stand-score',
			answered: 12,
			counts: [3, 3, 3, 2, 1],
		},
		{
			key: 'stand-better',
			answered: 6,
			counts: [],
		},
		{
			key: 'stand-done',
			answered: 12,
			counts: [7, 4, 2, 1],
		},
		{
			key: 'stand-done-more',
			answered: 1,
			counts: [],
		},
		{
			key: 'come-again',
			answered: 20,
			counts: [0, 0, 20],
		},
		{
			key: 'why-not',
			answered: 14,
			counts: [],
		},
		{
			key: 'province',
			answered: 18,
			counts: [0, 1, 0, 3, 0, 1, 4, 3, 1, 2, 0, 3],
		},
		{
			key: 'anything-else',
			answered: 5,
			counts: [],
		},
		{
			key: 'may-mail',
			answered: 5,
			counts: [3, 2],
		},
	],
};

const meta: Meta<typeof SurveyResults> = {
	title: 'Dashboard/Surveys/SurveyResults',
	component: SurveyResults,
	parameters: {
		dashboard: true,
		msw: SURVEY_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		survey: SURVEY,
		pages: PAGES,
		part: 'resultaten',
		canEdit: true,
		filters: [],
		onFiltersChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResults>;

export const Default: Story = {};

export const Filtered: Story = {
	args: {
		filters: [
			{
				questionKey: 'come-again',
				operator: 'is',
				values: [2],
			},
		],
	},
	parameters: {
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
			http.post('*/rest/v1/rpc/survey_results', async ({ request }) => {
				const { filters } = await request.json() as { filters: unknown[] };

				return HttpResponse.json(filters.length > 0 ? FILTERED_NUMBERS : NUMBERS);
			}),
			OPEN_ANSWER_PAGES,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
