import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import {
	BETTER_QUESTION,
	DONE_QUESTION,
	PROVINCE_QUESTION,
	RATING_QUESTION,
	REMARK_QUESTION,
	STAND_QUESTION,
} from '@/modules/surveys/surveysStoryData';

import SurveyQuestionStep from './SurveyQuestionStep';

import './SurveyQuestionStep.scss';

const meta: Meta<typeof SurveyQuestionStep> = {
	title: 'Site/SurveyQuestionStep',
	component: SurveyQuestionStep,
	parameters: {
		// A part of the survey page's white panel, not a page: it stands on its own, with room around it.
		siteFrame: false,
	},
	args: {
		question: {
			key: 'meetup',
			kind: 'single',
			title: 'Welke meetup lijkt je het leukst?',
			isRequired: true,
			items: ['Spelletjesmiddag', 'Samen naar de bios', 'Karaoke', 'Cosplay-fotoshoot', 'Picknick in het park'],
			hasOther: true,
			followUps: [],
		},
		answer: 0,
		onAnswerChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionStep>;

export const Default: Story = {};

export const Multiple: Story = {
	args: {
		question: {
			...DONE_QUESTION,
			maxChoices: 2,
		},
		answer: [0, 1],
	},
};

export const YesNo: Story = {
	args: {
		question: STAND_QUESTION,
		answer: 0,
	},
};

export const Rating: Story = {
	args: {
		question: RATING_QUESTION,
		answer: 4,
	},
};

export const List: Story = {
	args: {
		question: PROVINCE_QUESTION,
		answer: undefined,
	},
};

export const Open: Story = {
	args: {
		question: REMARK_QUESTION,
		answer: 'De stand was super gezellig!',
	},
};

export const FollowUp: Story = {
	args: {
		question: BETTER_QUESTION,
		answer: 'Meer plek om te zitten',
	},
};
