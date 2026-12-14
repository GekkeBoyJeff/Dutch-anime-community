// Storybook story for SurveyCanvas: a draft after a con with three pages, the rule that skips the second page for whoever
// was not at the stand, and follow-up questions under their answers (Default). A click on a question opens it on its
// card; its changes go to the story's actions, so the cards stay as they are.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITOR_PAGES, EDITOR_SURVEY } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';

import SurveyCanvas from './SurveyCanvas';

const meta: Meta<typeof SurveyCanvas> = {
	title: 'Dashboard/Surveys/SurveyCanvas',
	component: SurveyCanvas,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		docs: {
			description: {
				component: 'A survey draft on a plane with dots, from the desktop width up: "Begin", the pages from left to right as columns of question cards with their follow-up questions under them, arrows between the pages labelled with their rules, and "Bedankt!" at the end. A question opens on its card to be changed, and the bar at the bottom adds to the chosen page, zooms and takes changes back. Without `canEdit` it is only looked at.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		items: EDITOR_PAGES,
		fillModes: EDITOR_SURVEY.fill_modes,
		closesOn: EDITOR_SURVEY.closes_on,
		canEdit: true,
		canUndo: true,
		canRedo: false,
		onItemsChange: fn(),
		onUndo: fn(),
		onRedo: fn(),
		onOpenSettings: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyCanvas>;

export const Default: Story = {};
