// Storybook stories for SurveyQuestionChart: a score with its average and a bar per score from 5 down, two of them
// opening a follow-up question (Default); yes or no over one shared bar (YesNo); more choices with "Iets anders" and
// its follow-up question, adding up to more than 100% (MoreChoices); one choice with "Alleen …" on its bars, shown
// while the pointer is on a bar (OneChoice); a list of twelve provinces as its five most picked and the rest
// (List); and yes or no as small as under the question it follows up (Small).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { listSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import type { SurveyAsked } from '@/modules/surveys/lib/surveyPages';
import { NUMBERS, PAGES } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';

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
		layout: 'padded',
		column: 6,
		docs: {
			description: {
				component: 'The numbers of one question of a survey drawn the way its kind reads best: yes or no as two percentages over one shared bar, a score as its average beside a bar per score from the highest down, one or more choices as a bar per answer, and a long list as its five most picked with the rest together. The bar of an answer that opens a follow-up question says so; with `onFilter`, a question with one choice gets "Alleen …" on its bars. `size` small is for under the question a follow-up question hangs under.',
			},
		},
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
