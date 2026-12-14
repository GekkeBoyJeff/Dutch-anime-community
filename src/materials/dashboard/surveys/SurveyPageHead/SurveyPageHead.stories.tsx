// Storybook stories for SurveyPageHead: the head of the second page of a draft after a con, with its name typed in place
// and its ⋯ menu (Default), and the same head as a sent survey shows it, only to read (Sent).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITOR_PAGES } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';

import SurveyPageHead from './SurveyPageHead';

const meta: Meta<typeof SurveyPageHead> = {
	title: 'Dashboard/Surveys/SurveyPageHead',
	component: SurveyPageHead,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'The head of one page of a survey: "Pagina 2" and the page\'s name, typed in place in a draft\'s editor with a ⋯ menu that gives the page a rule ("Alleen bij een antwoord", which `onOpenRule` then opens), moves or removes it (`onItemsChange`), and only read without it. `problem` puts a red warning after the name.',
			},
		},
	},
	args: {
		page: EDITOR_PAGES[1],
		pages: EDITOR_PAGES,
		place: 1,
		onItemsChange: fn(),
		onOpenRule: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyPageHead>;

export const Default: Story = {};

export const Sent: Story = {
	args: {
		onItemsChange: undefined,
	},
};
