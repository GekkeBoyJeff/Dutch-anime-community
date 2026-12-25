import { fn } from 'storybook/test';

import { PAGES, toResult } from '@/modules/surveys/surveysStoryData';

import SurveyResultCard from './SurveyResultCard';

// The questions of the survey by key.
const QUESTIONS_BY_KEY = new Map(PAGES.flatMap((page) => page.questions.map((question) => [question.key, question])));

const meta = {
	title: 'Dashboard/Surveys/SurveyResultCard',
	component: SurveyResultCard,
	parameters: {
		column: 6,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('stand-score')),
		onFilter: fn(),
	},
};

export default meta;

export const Default = {};

export const YesNo = {
	parameters: {
		column: 12,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('at-stand')),
	},
};

export const OpenQuestion = {
	parameters: {
		column: 12,
	},
	args: {
		result: toResult(QUESTIONS_BY_KEY.get('anything-else')),
	},
};
