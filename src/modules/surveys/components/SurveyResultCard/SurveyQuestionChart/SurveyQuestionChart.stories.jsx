import { fn } from 'storybook/test';

import { listSurveyQuestions } from '@/modules/surveys/lib/surveyPages';
import { NUMBERS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyQuestionChart from './SurveyQuestionChart';

// One question or follow-up question of the survey with its numbers, as the chart takes them: its follow-up questions
// with how many answered each.
const toChart = (key) => {
	const asked = listSurveyQuestions(PAGES).find((listed) => listed.asked.key === key)?.asked;
	const countAnswers = (questionKey) => NUMBERS.questions.find((entry) => entry.key === questionKey);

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

const meta = {
	title: 'Dashboard/Surveys/SurveyQuestionChart',
	component: SurveyQuestionChart,
	parameters: {
		column: 6,
	},
	args: toChart('stand-score'),
};

export default meta;

export const Default = {};

export const YesNo = {
	args: toChart('at-stand'),
};

export const MoreChoices = {
	args: toChart('stand-done'),
};

export const OneChoice = {
	args: {
		...toChart('come-again'),
		onFilter: fn(),
	},
};

export const List = {
	args: toChart('province'),
};

export const Small = {
	parameters: {
		column: 4,
	},
	args: {
		...toChart('may-mail'),
		size: 'small',
	},
};
