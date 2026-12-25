import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { SurveyReportAnswers } from '@/modules/surveys/data/surveyResults';
import { describeFillMode } from '@/modules/surveys/lib/fillModes';
import type { SurveyFollowUp } from '@/modules/surveys/lib/surveyPages';
import {
	NUMBERS,
	OPEN_ANSWERS,
	OPEN_QUESTION,
	PAGES,
	RESULT_PAGES,
	SCORE_QUESTION,
	SURVEY,
} from '@/modules/surveys/surveysStoryData';

import SurveyReport from './SurveyReport';

// The survey after a con, open for a week and closed since.
const CON_SURVEY = {
	...SURVEY,
	title: 'Hoe was Dutch Comic Con zomer?',
	status: 'closed' as const,
	audience: 'scanned' as const,
	sent_at: '2026-11-24T10:00:00Z',
	closes_on: '2026-11-30',
};

// Every answer to "Wat kan beter?", each with the score that opened it, and to "Nog iets kwijt?".
const ANSWERS: SurveyReportAnswers[] = [
	{
		asked: SCORE_QUESTION.followUps[0] as SurveyFollowUp,
		parent: SCORE_QUESTION,
		items: [
			'Meer plek om te zitten, na een uur lopen wil je even zitten.',
			'De rij voor de fotobooth was echt te lang.',
			'Pictionary was leuk maar je kon de tekeningen niet goed zien.',
			'Te druk op zaterdag, op zondag was het fijner.',
			'Langer open op zondag, om vier uur was het al dicht.',
		].map((text) => ({
			text,
			answeredBy: 'Anoniem',
			openingAnswer: 'Gaf een 2',
		})),
	},
	{
		asked: OPEN_QUESTION,
		items: OPEN_ANSWERS.map((answer) => ({
			text: answer.text,
			answeredBy: describeFillMode(answer.mode, answer.name),
		})),
	},
];

const meta: Meta<typeof SurveyReport> = {
	title: 'Dashboard/Surveys/SurveyReport',
	component: SurveyReport,
	args: {
		survey: CON_SURVEY,
		pages: PAGES,
		numbers: NUMBERS,
		items: RESULT_PAGES,
		hasCover: true,
		hasAnswerSheets: false,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyReport>;

export const Default: Story = {};

export const WithAnswers: Story = {
	args: {
		answers: ANSWERS,
		hasAnswerSheets: true,
	},
};

export const Preview: Story = {
	args: {
		answers: ANSWERS,
		variant: 'preview',
	},
};
