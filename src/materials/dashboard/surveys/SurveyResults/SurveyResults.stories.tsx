// Storybook stories for SurveyResults: the "Resultaten" tab of a sent survey with its numbers on top and its questions
// page by page, each in a chart of its kind with its follow-up questions (Default); the same after "Alleen Nee" on "Kom
// je volgend jaar weer?", every number counting only those 20 people (Filtered); and the tab when loading the results
// fails (Failed). Mock Service Worker answers the survey with its pages, its numbers (narrowed when the request has
// filters) and the first answers to each open question.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { SurveyNumbers } from '@/data/surveys/surveys';
import {
	NUMBERS,
	OPEN_ANSWER_PAGES,
	PAGES,
	SURVEY,
	SURVEY_ANSWERS,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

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
		layout: 'padded',
		dashboard: true,
		msw: SURVEY_ANSWERS,
		docs: {
			description: {
				component: 'A sent survey, in three tabs: "Resultaten" with how many answered, how many filled it in completely and how, then its questions page by page, each in a chart of its kind with its follow-up questions under it, narrowed to one page or, with "Filter op een antwoord" or "Alleen …" on a bar, to who gave an answer; "Vragen" with its pages and what was asked on them; and "Wie" with who answered with a name (only with edit access to "Inhoud"). Pick the tab with `part`.',
			},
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
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResults>;

export const Default: Story = {};

export const Filtered: Story = {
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
	// "Alleen Nee" shows from the tablet width up; the story presses it at any width, so a phone shows the filtered results
	// too.
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', {
			name: 'Alleen Nee',
			hidden: true,
		}));
		await canvas.findByText('Kom je volgend jaar weer?', { selector: '.survey-results-chip-question' });
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
