import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { SurveyFillData } from '@/modules/surveys/data/surveyFill';
import { PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyForm from './SurveyForm';

import './SurveyPageStep/SurveyPageStep.scss';
import './SurveyPageStep/SurveyQuestionStep/SurveyQuestionStep.scss';
import './SurveyForm.scss';

// A sent survey that closes far ahead, open to every way of filling in, for a visitor who is not signed in.
const FILL: SurveyFillData = {
	survey: {
		id: 12,
		title: 'Hoe was de con?',
		status: 'open',
		fill_modes: ['anonymous', 'discord_name', 'account'],
		closes_on: '2099-01-31',
	},
	pages: PAGES,
	hasAnswered: false,
	ownAnswers: {},
};

// Ja at the stand, a 2 for it with what can be better, and two things done there.
const STAND_ANSWERS = {
	'at-stand': 0,
	'stand-score': 2,
	'stand-better': 'Meer plek om te zitten',
	'stand-done': [0, 1],
};

const meta: Meta<typeof SurveyForm> = {
	title: 'Site/SurveyForm',
	component: SurveyForm,
	parameters: {
		// A part of the survey page's white panel, not a page: it stands on its own, with room around it.
		siteFrame: false,
	},
	args: {
		fill: FILL,
		progress: { name: 'choose' },
		onProgressChange: fn(),
		answers: {},
		onAnswersChange: fn(),
		onSend: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyForm>;

export const Default: Story = {};

export const Page: Story = {
	args: {
		progress: {
			name: 'page',
			place: 1,
		},
		answers: STAND_ANSWERS,
	},
};

export const OwnAnswers: Story = {
	args: {
		fill: {
			...FILL,
			member: {
				id: 1,
				discordHandle: 'namesurname',
				name: 'Name Surname',
			},
			hasAnswered: true,
			ownAnswers: STAND_ANSWERS,
		},
		answers: STAND_ANSWERS,
		onRemove: fn(),
	},
};
