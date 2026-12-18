// Storybook story for SurveyQuestionNumber: the number of a question with one choice (Default); pick another `kind` in
// the controls for its colour.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SurveyQuestionNumber from './SurveyQuestionNumber';

const meta: Meta<typeof SurveyQuestionNumber> = {
	title: 'Dashboard/Surveys/SurveyQuestionNumber',
	component: SurveyQuestionNumber,
	parameters: {
		docs: {
			description: {
				component: 'The number of a question in a survey, in the colour of its kind: butter for a score, sage for an open question, lilac for the other kinds.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionNumber>;

export const Default: Story = {
	args: {
		value: 1,
		kind: 'single',
	},
};
