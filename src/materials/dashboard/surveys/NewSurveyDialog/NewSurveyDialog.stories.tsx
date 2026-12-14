// Storybook stories for NewSurveyDialog: "Nieuwe enquête" with three earlier surveys to copy, the newest chosen with its
// three pages, rule and follow-up questions under "Dit gaat mee" (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITOR_PAGES, EDITOR_SURVEY } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';
import { PAGES, SURVEY } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import NewSurveyDialog from './NewSurveyDialog';

const meta: Meta<typeof NewSurveyDialog> = {
	title: 'Dashboard/Surveys/NewSurveyDialog',
	component: NewSurveyDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Nieuwe enquête": a copy of an earlier survey, shown with the pages, questions, follow-up questions and rules it takes over, or a blank survey. It only asks; the page makes the survey.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		items: [
			{
				survey: {
					...EDITOR_SURVEY,
					title: 'Hoe was Dutch Comic Con winter?',
					status: 'open',
					response_count: 86,
					event_id: 4,
					sent_at: '2026-12-08T18:00:00Z',
				},
				pages: EDITOR_PAGES,
			},
			{
				survey: {
					...SURVEY,
					id: 9,
					title: 'Hoe was Heroes Made in Asia?',
					closes_on: '2026-03-22',
					response_count: 97,
					event_id: 3,
				},
				pages: PAGES,
			},
			{
				survey: SURVEY,
				pages: PAGES,
			},
		],
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof NewSurveyDialog>;

export const Default: Story = {};
