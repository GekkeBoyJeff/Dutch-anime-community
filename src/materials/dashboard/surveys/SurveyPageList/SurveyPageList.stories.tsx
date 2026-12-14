// Storybook stories for SurveyPageList: the pages of a draft after a con as its editor shows them below the desktop
// width, with "+ Vraag", "Pagina" and a sheet for a question or the rule (Default), the same draft once the first question
// became an open question, so the rule of the second page shows in red (RuleNoLongerHolds), and the same pages as a sent
// survey's "Vragen" tab shows them, only to read (Sent).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { BROKEN_RULE_PAGES, BROKEN_RULE_PROBLEMS } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';
import { PAGES } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyPageList from './SurveyPageList';

const meta: Meta<typeof SurveyPageList> = {
	title: 'Dashboard/Surveys/SurveyPageList',
	component: SurveyPageList,
	parameters: {
		layout: 'padded',
		column: 6,
		docs: {
			description: {
				component: 'The pages of a survey under each other: each page with its number, its name and the rule that can skip it, and its questions as numbered rows with their follow-up questions in lilac under them. With `onItemsChange` (a draft\'s editor below the desktop width) a row opens its question in a sheet, and "+ Vraag" and "Pagina" add to it; without it the list is only read.',
			},
		},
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
