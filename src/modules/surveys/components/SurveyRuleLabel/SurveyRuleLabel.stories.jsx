import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyRuleLabel from './SurveyRuleLabel';

const meta = {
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
		editor: {
			open: true,
			onOpenChange: fn(),
			onItemsChange: fn(),
		},
	},
};

export default meta;

export const Default = {};

export const NoLongerHolds = {
	args: {
		page: BROKEN_RULE_PAGES[1],
		pages: BROKEN_RULE_PAGES,
		problems: BROKEN_RULE_PROBLEMS,
		before: PAGES,
	},
};

export const Sent = {
	args: {
		wording: 'only',
		editor: undefined,
	},
};
