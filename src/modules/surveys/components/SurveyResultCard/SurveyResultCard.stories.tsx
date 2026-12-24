import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import { NUMBERS, OPEN_ANSWERS, PAGES, SURVEY, toResult } from '@/modules/surveys/surveysStoryData';

import SurveyResultCard from './SurveyResultCard';

// The questions of the survey by key.
const QUESTIONS_BY_KEY = new Map(PAGES.flatMap((page) => page.questions.map((question) => [question.key, question])));

const meta: Meta<typeof SurveyResultCard> = {
	title: 'Dashboard/Surveys/SurveyResultCard',
	component: SurveyResultCard,
	parameters: {
		column: 6,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('stand-score') as SurveyQuestion),
		onFilter: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResultCard>;

export const Default: Story = {};

export const YesNo: Story = {
	parameters: {
		column: 12,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('at-stand') as SurveyQuestion),
	},
};

export const OpenQuestion: Story = {
	parameters: {
		column: 12,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('anything-else') as SurveyQuestion),
	},
};
