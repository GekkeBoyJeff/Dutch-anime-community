// Storybook stories for SurveyExportDialog: "Enquête exporteren" with the choice between a pdf and a csv (Default).
// "Exporteren" loads every answer and then prints or downloads, so a story never presses it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { NUMBERS, QUESTIONS, SURVEY } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyExportDialog from './SurveyExportDialog';

const meta: Meta<typeof SurveyExportDialog> = {
	title: 'Dashboard/Surveys/SurveyExportDialog',
	component: SurveyExportDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Enquête exporteren": a pdf of the results with the bars, to read or share, through the browser\'s print dialog; or a csv with every answer, one row per response, for Excel or Sheets.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		survey: SURVEY,
		questions: QUESTIONS,
		numbers: NUMBERS,
		open: true,
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyExportDialog>;

export const Default: Story = {};
