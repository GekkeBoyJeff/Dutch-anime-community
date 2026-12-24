import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyRuleLabel from './SurveyRuleLabel';

const meta: Meta<typeof SurveyRuleLabel> = {
	title: 'Dashboard/Surveys/SurveyRuleLabel',
	component: SurveyRuleLabel,
	parameters: {
		// Known: its Popover has no name for a screen reader (aria-dialog-name).
		a11y: { test: 'todo' },
		docs: {
			// An open panel stands over the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 480,
			},
		},
	},
	args: {
		page: PAGES[1],
		pages: PAGES,
		wording: 'arrow',
		problems: [],
		open: true,
		onOpenChange: fn(),
		onItemsChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyRuleLabel>;

export const Default: Story = {};

export const NoLongerHolds: Story = {
	args: {
		page: BROKEN_RULE_PAGES[1],
		pages: BROKEN_RULE_PAGES,
		problems: BROKEN_RULE_PROBLEMS,
		before: PAGES,
	},
};

export const Sent: Story = {
	args: {
		wording: 'only',
		open: false,
		onItemsChange: undefined,
	},
};
