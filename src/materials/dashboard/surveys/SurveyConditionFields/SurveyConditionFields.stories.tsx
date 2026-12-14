// Storybook stories for SurveyConditionFields: the rule of the second page of a draft after a con, which shows only to
// whoever said Ja at the stand (Default), and the same rule once that question became an open question, so its condition
// shows in red (NoLongerHolds). Changes go to the story's actions, so the fields stay as they are.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';
import { PAGES } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyConditionFields from './SurveyConditionFields';

const meta: Meta<typeof SurveyConditionFields> = {
	title: 'Dashboard/Surveys/SurveyConditionFields',
	component: SurveyConditionFields,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'The fields of one page\'s rule in a survey draft: per condition the question on an earlier page it looks at, how it looks at the answer (is, is niet, is ingevuld, is niet ingevuld) and which answers, "+ Nog een voorwaarde" (all conditions must hold), and where everyone goes for whom they do not. The label of the rule opens them in its panel (SurveyRuleLabel).',
			},
		},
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
