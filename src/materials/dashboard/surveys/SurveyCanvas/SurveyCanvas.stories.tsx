// Storybook stories for SurveyCanvas: a draft after a con with three pages, the rule that skips the second page for
// whoever was not at the stand, and follow-up questions under their answers (Default), and the same draft once the first
// question became an open question, so the rule shows in red and its panel offers to put the question back
// (RuleNoLongerHolds). A click on a question opens it on its card, a click on "Bij Ja" opens the rule; changes go to the
// story's actions, so the cards stay as they are.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS, EDITOR_SURVEY } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';
import { PAGES } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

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
