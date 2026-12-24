import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { BROKEN_RULE_PAGES, DRAFT_SURVEY, EDITOR_SURVEY, PAGES, SURVEY } from '@/modules/surveys/surveysStoryData';
import type { Tables } from '@/types/database.types';

import SurveyEditorPage from './SurveyEditorPage';

// What the editor asks: the survey (.maybeSingle(), so a list), and what its buttons send: the pages and the settings
// as they are saved, for "Versturen" the con's name (.single(), so one object) and the size of its staff, and sending.
const answerEditor = (surveys: Tables<'surveys'>[]) => [
	http.get('*/rest/v1/surveys', () => HttpResponse.json(surveys)),
	http.patch('*/rest/v1/surveys', () => new HttpResponse(null, { status: 204 })),
	http.get('*/rest/v1/events', () => HttpResponse.json({ name: 'Dutch Comic Con zomer' })),
	http.post('*/rest/v1/rpc/count_staff', () => HttpResponse.json(38)),
	http.post('*/rest/v1/rpc/send_survey', () => new HttpResponse(null, { status: 204 })),
];

const meta: Meta<typeof SurveyEditorPage> = {
	title: 'Dashboard/Surveys/SurveyEditorPage',
	component: SurveyEditorPage,
	parameters: {
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/bewerken/',
				query: { id: '14' },
			},
		},
		msw: answerEditor([EDITOR_SURVEY]),
		docs: {
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyEditorPage>;

export const Default: Story = {};

export const RuleNoLongerHolds: Story = {
	parameters: {
		msw: answerEditor([
			{
				...EDITOR_SURVEY,
				pages: BROKEN_RULE_PAGES,
			},
		]),
	},
};

export const Empty: Story = {
	parameters: {
		msw: answerEditor([
			{
				...EDITOR_SURVEY,
				title: 'Nieuwe enquête',
				pages: [],
			},
		]),
	},
};

export const Sent: Story = {
	parameters: {
		msw: answerEditor([
			{
				...SURVEY,
				id: 14,
			},
		]),
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: answerEditor([]),
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
