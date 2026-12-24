import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, EDITOR_SURVEY, PAGES } from '@/modules/surveys/surveysStoryData';

import SurveyCanvas from './SurveyCanvas';

const meta: Meta<typeof SurveyCanvas> = {
	title: 'Dashboard/Surveys/SurveyCanvas',
	component: SurveyCanvas,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		docs: {
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		items: PAGES,
		fillModes: EDITOR_SURVEY.fill_modes,
		closesOn: EDITOR_SURVEY.closes_on,
		canEdit: true,
		canUndo: true,
		canRedo: false,
		onItemsChange: fn(),
		problems: [],
		earlierItems: [],
		onUndo: fn(),
		onRedo: fn(),
		onOpenSettings: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyCanvas>;

export const Default: Story = {};

export const RuleNoLongerHolds: Story = {
	args: {
		items: BROKEN_RULE_PAGES,
		problems: BROKEN_RULE_PROBLEMS,
		earlierItems: [PAGES],
	},
};
