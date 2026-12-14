// Storybook stories for SurveyResults: the "Resultaten" tab of a sent survey with its numbers, the bars of its choice
// questions and the first open answers (Default), and the tab when loading the results fails (Failed). Mock Service
// Worker answers the survey with its questions, its numbers and the first open answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import {
	PAGES,
	SURVEY,
	SURVEY_ANSWERS,
} from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyResults from './SurveyResults';

const meta: Meta<typeof SurveyResults> = {
	title: 'Dashboard/Surveys/SurveyResults',
	component: SurveyResults,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: SURVEY_ANSWERS,
		docs: {
			description: {
				component: 'A sent survey, in three tabs: "Resultaten" with the numbers and per question its bars or first open answers, "Vragen" with its pages and what was asked on them, and "Wie" with who answered with a name (only with edit access to "Inhoud"). Pick the tab with `part`.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		survey: SURVEY,
		pages: PAGES,
		part: 'resultaten',
		canEdit: true,
	},
};

export default meta;

type Story = StoryObj<typeof SurveyResults>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
