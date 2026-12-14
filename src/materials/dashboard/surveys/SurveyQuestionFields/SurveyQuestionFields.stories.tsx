// Storybook stories for SurveyQuestionFields: a score with the words at its ends and a follow-up question at 1 or 2
// (Default), more choices with "Iets anders" and a follow-up question there (Choices), a yes-or-no question (YesOrNo)
// and an open question with a follow-up question when it is filled in (Open). Changes go to the story's actions, so the
// fields stay as they are.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { SurveyQuestion } from '@/lib/surveys/surveyPages';
import { EDITOR_PAGES } from '@/materials/dashboard/surveys/SurveyEditorPage/SurveyEditorPage.stories';

import SurveyQuestionFields from './SurveyQuestionFields';

// The questions of the draft after a con, in order: the yes-or-no question is the first, the score the second.
const QUESTIONS = EDITOR_PAGES.flatMap((page) => page.questions);

// The question of the draft with this key.
const findQuestion = (key: string): SurveyQuestion => QUESTIONS.find((question) => question.key === key) as SurveyQuestion;

const meta: Meta<typeof SurveyQuestionFields> = {
	title: 'Dashboard/Surveys/SurveyQuestionFields',
	component: SurveyQuestionFields,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'One question of a survey draft as it is changed: its title, its choices or its scale with the words at the ends, the settings of its kind, its kind and whether it is required, and the follow-up questions under its answers. The canvas opens it on the question\'s card; the list on a phone opens it in a sheet.',
			},
		},
	},
	args: {
		question: findQuestion('stand-score'),
		number: 2,
		menuItems: [
			{
				label: 'Eerder',
				icon: 'arrow-up',
				onClick: fn(),
			},
			{
				label: 'Later',
				icon: 'arrow-down',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionFields>;

export const Default: Story = {};

export const Choices: Story = {
	args: {
		question: findQuestion('stand-done'),
		number: 3,
	},
};

export const YesOrNo: Story = {
	args: {
		question: findQuestion('at-stand'),
		number: 1,
	},
};

export const Open: Story = {
	args: {
		question: findQuestion('anything-else'),
		number: 6,
	},
};
