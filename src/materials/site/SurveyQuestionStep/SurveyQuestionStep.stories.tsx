// Storybook stories for SurveyQuestionStep: each kind of question with its field and an answer picked or typed: one
// choice (Default), more choices (Multiple), a score from 1 to 5 (Rating) and an open question (Open). The questions
// are those of the survey the surveys' stories show.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { QUESTIONS } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyQuestionStep from './SurveyQuestionStep';

const [SINGLE_QUESTION, MULTIPLE_QUESTION, RATING_QUESTION, OPEN_QUESTION] = QUESTIONS;

const meta: Meta<typeof SurveyQuestionStep> = {
	title: 'Site/SurveyQuestionStep',
	component: SurveyQuestionStep,
	parameters: {
		// A part of the survey page's white panel, not a page: it stands on its own, with room around it.
		siteFrame: false,
		layout: 'padded',
		docs: {
			description: {
				component: 'One question of a survey being filled in at /enquete/: its title, and the field to answer it with, round buttons for one choice, boxes for several, the scores 1 to 5, or a text box. The title names the field for a screen reader.',
			},
		},
	},
	args: {
		question: SINGLE_QUESTION,
		answer: 1,
		onAnswerChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionStep>;

export const Default: Story = {};

export const Multiple: Story = {
	args: {
		question: MULTIPLE_QUESTION,
		answer: [0, 2],
	},
};

export const Rating: Story = {
	args: {
		question: RATING_QUESTION,
		answer: 4,
	},
};

export const Open: Story = {
	args: {
		question: OPEN_QUESTION,
		answer: 'Meer meetups in het oosten van het land.',
	},
};
