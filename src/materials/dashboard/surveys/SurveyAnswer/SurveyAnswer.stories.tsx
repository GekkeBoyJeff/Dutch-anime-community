// Storybook stories for SurveyAnswer: an answer to an open follow-up question, with the score that opened it and who
// gave it (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SurveyAnswer from './SurveyAnswer';

const meta: Meta<typeof SurveyAnswer> = {
	title: 'Dashboard/Surveys/SurveyAnswer',
	component: SurveyAnswer,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One written answer to an open question of a survey, as typed, with under it who gave it and, under a follow-up question, the answer that opened it. A survey\'s results show the first few under their question, and its pdf every one.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyAnswer>;

export const Default: Story = {
	args: {
		text: 'Meer plek om te zitten, na een uur lopen wil je even zitten.',
		caption: 'Gaf een 2 · Anoniem',
	},
};
