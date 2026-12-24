import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyConditionFields from './SurveyConditionFields';

const meta: Meta<typeof SurveyConditionFields> = {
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

type Story = StoryObj<typeof SurveyConditionFields>;

export const Default: Story = {};

export const NoLongerHolds: Story = {
	args: {
		page: BROKEN_RULE_PAGES[1],
		pages: BROKEN_RULE_PAGES,
		problems: BROKEN_RULE_PROBLEMS,
	},
};
