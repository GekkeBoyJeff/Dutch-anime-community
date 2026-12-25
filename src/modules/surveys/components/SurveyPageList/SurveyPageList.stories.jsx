import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyPageList from './SurveyPageList';

const meta: Meta<typeof SurveyPageList> = {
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

type Story = StoryObj<typeof SurveyPageList>;

export const Default: Story = {};

export const RuleNoLongerHolds: Story = {
	args: {
		items: BROKEN_RULE_PAGES,
		problems: BROKEN_RULE_PROBLEMS,
		earlierItems: [PAGES],
	},
};

export const Sent: Story = {
	args: {
		onItemsChange: undefined,
	},
};
