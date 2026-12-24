// Storybook stories for SurveyExportDialog: "Exporteren" with the pdf chosen, its switches and the sheets it makes, while
// no filter is on (Default); with the results filtered on who said Nee to "Kom je volgend jaar weer?", so "Alleen het
// filter" can be switched on (Filtered); and when loading the results fails (Failed). Mock Service Worker answers the
// survey, its numbers, its open answers and, for "Csv downloaden", three of its responses. "Pdf downloaden" opens the
// print window, so a story never presses it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { SURVEY_ANSWERS } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';
import { PAGES, SURVEY } from '@/modules/surveys/surveysStoryData';

import SurveyExportDialog from './SurveyExportDialog';

// Three responses as survey_responses gives them to edit access: one who skipped "De stand" and said Nee to coming
// again, with why; one with a name who did "Iets anders" at the stand; and one who said Misschien. The names come with
// the survey's numbers (response-1 is "Second Member").
const RESPONSES = [
	{
		id: 'response-3',
		mode: 'anonymous',
		answers: {
			'at-stand': 1,
			'come-again': 2,
			'why-not': 'Ik ga verhuizen naar het buitenland.',
		},
	},
	{
		id: 'response-1',
		mode: 'discord_name',
		answers: {
			'at-stand': 0,
			'stand-score': 2,
			'stand-better': 'De rij voor de fotobooth was echt te lang.',
			'stand-done': [0, 3],
			'stand-done-more': 'Stickers geruild met de mensen achter me.',
			'come-again': 0,
			province: 11,
		},
	},
	{
		id: 'response-4',
		mode: 'account',
		answers: {
			'at-stand': 0,
			'stand-score': 5,
			'come-again': 1,
		},
	},
];

const meta: Meta<typeof SurveyExportDialog> = {
	title: 'Dashboard/Surveys/SurveyExportDialog',
	component: SurveyExportDialog,
	parameters: {
		// Known: its list scrolls but cannot take the focus (scrollable-region-focusable).
		a11y: { test: 'todo' },
		layout: 'padded',
		dashboard: true,
		msw: [
			...SURVEY_ANSWERS,
			http.get('*/rest/v1/survey_responses', () => HttpResponse.json(RESPONSES)),
		],
		docs: {
			description: {
				component: '"Exporteren" on a sent survey\'s results: a pdf to read or share, with a cover of figures, the results page by page and, when asked, every open answer at the back, shown sheet by sheet before the print window makes it; or a csv with every answer, one row per response, for Excel or Sheets. "Alleen het filter" keeps only who the results\' filters count.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		survey: SURVEY,
		pages: PAGES,
		filters: [],
		open: true,
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyExportDialog>;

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
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
