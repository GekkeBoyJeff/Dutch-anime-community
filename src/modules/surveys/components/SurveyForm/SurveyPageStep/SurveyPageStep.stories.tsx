import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { LAST_PAGE, STAND_PAGE } from '@/modules/surveys/surveysStoryData';

import SurveyPageStep from './SurveyPageStep';

import './SurveyQuestionStep/SurveyQuestionStep.scss';
import './SurveyPageStep.scss';

const meta: Meta<typeof SurveyPageStep> = {
	title: 'Site/SurveyPageStep',
	component: SurveyPageStep,
	parameters: {
		// A part of the survey page's white panel, not a page: it stands on its own, with room around it.
		siteFrame: false,
	},
	args: {
		page: STAND_PAGE,
		answers: {
			'stand-score': 2,
			'stand-better': 'Meer plek om te zitten',
			'stand-done': [0, 1],
		},
		choiceOrders: {},
		onAnswerChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyPageStep>;

export const Default: Story = {};

export const LastPage: Story = {
	args: {
		page: LAST_PAGE,
		answers: {
			'come-again': 2,
			province: 3,
			'anything-else': 'De stand was super gezellig!',
		},
	},
};
