import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import { PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyQuestionFields from './SurveyQuestionFields';

// The questions of the draft after a con, in order: the yes-or-no question is the first, the score the second.
const QUESTIONS = PAGES.flatMap((page) => page.questions);

// The question of the draft with this key.
const findQuestion = (key: string): SurveyQuestion => QUESTIONS.find((question) => question.key === key) as SurveyQuestion;

const meta: Meta<typeof SurveyQuestionFields> = {
	title: 'Dashboard/Surveys/SurveyQuestionFields',
	component: SurveyQuestionFields,
	parameters: {
		column: 4,
	},
	args: {
		question: findQuestion('stand-score'),
		number: 2,
		menuItems: [
			{
				label: 'Eerder',
				icon: 'arrow-up',
				onClick: fn(),
			},
			{
				label: 'Later',
				icon: 'arrow-down',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionFields>;

export const Default: Story = {};

export const Choices: Story = {
	args: {
		question: findQuestion('stand-done'),
		number: 3,
	},
};

export const YesOrNo: Story = {
	args: {
		question: findQuestion('at-stand'),
		number: 1,
	},
};

export const Open: Story = {
	args: {
		question: findQuestion('anything-else'),
		number: 6,
	},
};
