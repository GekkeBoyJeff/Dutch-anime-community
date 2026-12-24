import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { OPEN_ANSWER_PAGES } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';
import { OPEN_ANSWERS, OPEN_QUESTION, SCORE_QUESTION } from '@/modules/surveys/surveysStoryData';

import SurveyOpenAnswerList from './SurveyOpenAnswerList';

// Thirty answers to the open question, its twelve over and over.
const MANY_ANSWERS = Array.from({ length: 30 }, (_, place) => OPEN_ANSWERS[place % OPEN_ANSWERS.length]);

const meta: Meta<typeof SurveyOpenAnswerList> = {
	title: 'Dashboard/Surveys/SurveyOpenAnswerList',
	component: SurveyOpenAnswerList,
	parameters: {
		dashboard: true,
		msw: [OPEN_ANSWER_PAGES],
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		surveyId: 12,
		asked: SCORE_QUESTION.followUps[0],
		parent: SCORE_QUESTION,
		selection: {
			filters: [],
			openedBy: null,
			search: '',
		},
		endText: 'Exporteren zet ze in een csv, met het cijfer erbij.',
	},
};

export default meta;

type Story = StoryObj<typeof SurveyOpenAnswerList>;

export const Default: Story = {};

export const Paged: Story = {
	args: {
		asked: OPEN_QUESTION,
		parent: undefined,
		endText: 'Exporteren zet ze in een csv.',
	},
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/survey_open_answers', async ({ request }) => {
				const { skip, size } = await request.json() as {
					skip: number;
					size: number;
				};

				return HttpResponse.json({
					total: MANY_ANSWERS.length,
					answers: MANY_ANSWERS.slice(skip, skip + size),
				});
			}),
		],
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.post('*/rest/v1/rpc/survey_open_answers', () => HttpResponse.json({
				total: 0,
				answers: [],
			})),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
