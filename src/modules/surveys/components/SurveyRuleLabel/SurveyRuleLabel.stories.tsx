// Storybook stories for SurveyRuleLabel: "Bij Ja" on the arrow into the second page of a draft after a con, with its
// panel open on the fields of the rule (Default); the same label once the first question became an open question, red,
// with its panel saying what is wrong and offering to put the question back (NoLongerHolds); and the label as a sent
// survey shows it above the page, only to read (Sent). Changes go to the story's actions.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS } from '@/modules/surveys/pages/SurveyEditorPage/SurveyEditorPage.stories';
import { PAGES } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';

import SurveyRuleLabel from './SurveyRuleLabel';

const meta: Meta<typeof SurveyRuleLabel> = {
	title: 'Dashboard/Surveys/SurveyRuleLabel',
	component: SurveyRuleLabel,
	parameters: {
		// Known: its Popover has no name for a screen reader (aria-dialog-name).
		a11y: { test: 'todo' },
		layout: 'padded',
		docs: {
			description: {
				component: 'The label of a survey page\'s rule, which opens the rule in a panel under it: "Bij Ja" on the arrow into the page on the canvas (`wording` arrow), "Alleen bij Ja op vraag 1" above the page in the list on a phone (`wording` only). Once the rule no longer holds (`problems`) the label is red, and the panel first says what is wrong, with "Regel aanpassen" and, with `before` (the pages when the rule last held), "Vraag 1 terugzetten". Without `onItemsChange` it is only read.',
			},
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
