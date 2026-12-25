import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SurveyQuestionNumber from './SurveyQuestionNumber';

const meta: Meta<typeof SurveyQuestionNumber> = {
	title: 'Dashboard/Surveys/SurveyQuestionNumber',
	component: SurveyQuestionNumber,
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionNumber>;

export const Default: Story = {
	args: {
		value: 1,
		kind: 'single',
	},
};
