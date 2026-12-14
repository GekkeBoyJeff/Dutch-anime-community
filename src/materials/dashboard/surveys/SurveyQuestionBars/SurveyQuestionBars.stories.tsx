// Storybook stories for SurveyQuestionBars: a score question as five bars, 1 to 5, with how many picked each (Default).
// A choice question shows its own choices in their order instead.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { NUMBERS, QUESTIONS } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyQuestionBars from './SurveyQuestionBars';

// The score question of the survey, and its numbers.
const RATING_QUESTION = QUESTIONS.find((question) => question.kind === 'rating');
const RATING_NUMBERS = NUMBERS.questions.find((question) => question.key === RATING_QUESTION?.key);

const meta: Meta<typeof SurveyQuestionBars> = {
	title: 'Dashboard/Surveys/SurveyQuestionBars',
	component: SurveyQuestionBars,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One question of a survey as bars: its choices in their own order, or the scores 1 to 5, with how many picked each. A survey\'s results, a con\'s "Enquête" page and the pdf show it.',
			},
		},
	},
	args: {
		question: RATING_QUESTION,
		counts: RATING_NUMBERS?.counts,
		answered: RATING_NUMBERS?.answered,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionBars>;

export const Default: Story = {};
