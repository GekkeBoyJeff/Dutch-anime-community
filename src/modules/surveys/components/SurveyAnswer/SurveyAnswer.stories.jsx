import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SurveyAnswer from './SurveyAnswer';

const meta: Meta<typeof SurveyAnswer> = {
	title: 'Dashboard/Surveys/SurveyAnswer',
	component: SurveyAnswer,
};

export default meta;

type Story = StoryObj<typeof SurveyAnswer>;

export const Default: Story = {
	args: {
		text: 'Meer plek om te zitten, na een uur lopen wil je even zitten.',
		answeredBy: 'Anoniem',
		openingAnswer: 'Gaf een 2',
	},
};
