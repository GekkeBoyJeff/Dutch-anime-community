// Storybook stories for SurveyQuestionDialog: "Vraag toevoegen" with a choice question and its choices typed, one per
// line (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SurveyQuestionDialog from './SurveyQuestionDialog';

const meta: Meta<typeof SurveyQuestionDialog> = {
	title: 'Dashboard/Surveys/SurveyQuestionDialog',
	component: SurveyQuestionDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Vraag toevoegen" in a survey: the kind of question first, then the question. A choice question also gets its choices, one per line (at least two), and every question can be made "niet verplicht". The same dialog changes a question; without a draft it is closed.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		draft: {
			kind: 'single',
			title: 'Wat wil je volgend jaar doen?',
			itemLines: 'Spelletjesmiddag\nSamen naar de bios\nKaraoke',
			isRequired: true,
		},
		onDraftChange: fn(),
		onSave: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionDialog>;

export const Default: Story = {};
