import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { SurveyFillData } from '@/modules/surveys/data/surveyFill';
import { SURVEY_PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyForm from './SurveyForm';

import '@/modules/surveys/components/SurveyPageStep/SurveyPageStep.scss';
import '@/modules/surveys/components/SurveyQuestionStep/SurveyQuestionStep.scss';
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
	pages: SURVEY_PAGES,
	hasAnswered: false,
	ownAnswers: {},
};

// Ja at the stand, a 2 for it with what can be better, and two things done there.
const STAND_ANSWERS = {
	stand: 0,
	score: 2,
	'score-better': 'Meer plek om te zitten',
	done: [0, 1],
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
