import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { listSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { SurveyAsked } from '@/modules/surveys/lib/surveyPages';
import { NUMBERS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyQuestionChart from './SurveyQuestionChart';
import type { SurveyQuestionChartProps } from './SurveyQuestionChart';

// One question or follow-up question of the survey with its numbers, as the chart takes them: its follow-up questions
// with how many answered each.
const toChart = (key: string): SurveyQuestionChartProps => {
	const asked = listSurveyQuestions(PAGES).find((listed) => listed.asked.key === key)?.asked as SurveyAsked;
	const countAnswers = (questionKey: string) => NUMBERS.questions.find((entry) => entry.key === questionKey);

	return {
		question: asked,
		counts: countAnswers(key)?.counts ?? [],
		answered: countAnswers(key)?.answered ?? 0,
		followUps: 'followUps' in asked
			? asked.followUps.map((followUp) => ({
				question: followUp,
				answered: countAnswers(followUp.key)?.answered ?? 0,
			}))
			: [],
	};
};

const meta: Meta<typeof SurveyQuestionChart> = {
	title: 'Dashboard/Surveys/SurveyQuestionChart',
	component: SurveyQuestionChart,
	parameters: {
		column: 6,
	},
	args: toChart('stand-score'),
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionChart>;

export const Default: Story = {};

export const YesNo: Story = {
	args: toChart('at-stand'),
};

export const MoreChoices: Story = {
	args: toChart('stand-done'),
};

export const OneChoice: Story = {
	args: {
		...toChart('come-again'),
		onFilter: fn(),
	},
};

export const List: Story = {
	args: toChart('province'),
};

export const Small: Story = {
	parameters: {
		column: 4,
	},
	args: {
		...toChart('may-mail'),
		size: 'small',
	},
};
