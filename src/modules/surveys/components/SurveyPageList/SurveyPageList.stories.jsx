import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyPageList from './SurveyPageList';

const meta = {
	title: 'Dashboard/Surveys/SurveyPageList',
	component: SurveyPageList,
	parameters: {
		column: 6,
	},
	args: {
		items: PAGES,
		onItemsChange: fn(),
	},
};

export default meta;

export const Default = {};

export const RuleNoLongerHolds = {
	args: {
		items: BROKEN_RULE_PAGES,
		problems: BROKEN_RULE_PROBLEMS,
		earlierItems: [PAGES],
	},
};

export const Sent = {
	args: {
		onItemsChange: undefined,
	},
};
