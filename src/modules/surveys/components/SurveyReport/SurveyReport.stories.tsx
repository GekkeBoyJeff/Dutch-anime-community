// Storybook stories for SurveyReport: the pdf of the survey after a con on A4, a cover with its figures and then its
// three pages of results (Default); the same with every open answer at the back (WithAnswers); and the sheets small,
// as "Exporteren" shows them (Preview).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { RESULT_PAGES } from '@/modules/surveys/components/SurveyResultCard/SurveyResultCard.stories';
import { describeFillMode } from '@/modules/surveys/lib/fillModes';
import type { SurveyFollowUp } from '@/modules/surveys/lib/surveyPages';
import {
	NUMBERS,
	OPEN_ANSWERS,
	OPEN_QUESTION,
	PAGES,
	SCORE_QUESTION,
	SURVEY,
} from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';

import SurveyReport from './SurveyReport';
import type { SurveyReportAnswers } from './SurveyReport';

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
			caption: 'Gaf een 2 · Anoniem',
		})),
	},
	{
		asked: OPEN_QUESTION,
		items: OPEN_ANSWERS.map((answer) => ({
			text: answer.text,
			caption: describeFillMode(answer.mode, answer.name),
		})),
	},
];

const meta: Meta<typeof SurveyReport> = {
	title: 'Dashboard/Surveys/SurveyReport',
	component: SurveyReport,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The pdf of a sent survey\'s results on A4 sheets: a cover with its title, its period, four figures and what it was, then page by page each question\'s card with its follow-up questions, and with `hasAnswerSheets` every open answer at the back. It splits itself into sheets by measuring what it holds; as `preview` it shows the sheets small, each with its number and what is on it, as "Exporteren" does. On paper it prints through PrintSheet.',
			},
		},
	},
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
