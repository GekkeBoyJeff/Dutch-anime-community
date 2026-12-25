import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyConditionFields from './SurveyConditionFields';

const meta = {
	title: 'Dashboard/Surveys/SurveyConditionFields',
	component: SurveyConditionFields,
	parameters: {
		column: 4,
	},
	args: {
		page: PAGES[1],
		pages: PAGES,
		problems: [],
		onItemsChange: fn(),
	},
};

export default meta;

export const Default = {};

export const NoLongerHolds = {
	args: {
		page: BROKEN_RULE_PAGES[1],
		pages: BROKEN_RULE_PAGES,
		problems: BROKEN_RULE_PROBLEMS,
	},
};
