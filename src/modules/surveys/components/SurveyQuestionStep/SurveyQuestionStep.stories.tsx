// Storybook stories for SurveyQuestionStep: each kind of question with its field and an answer picked or typed: one
// choice with "Iets anders" (Default), several choices of which at most two (Multiple), yes or no (YesNo), a score
// with the words at its ends (Rating), a list with a search (List), an open question of several lines (Open), and a
// follow-up question with its small title (FollowUp). The questions are those of the survey the fill-in page's stories
// go through.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import {
	BETTER_QUESTION,
	DONE_QUESTION,
	PROVINCE_QUESTION,
	REMARK_QUESTION,
	SCORE_QUESTION,
	STAND_QUESTION,
} from '@/modules/surveys/components/SurveyPageStep/SurveyPageStep.stories';

import SurveyQuestionStep from './SurveyQuestionStep';

import './SurveyQuestionStep.scss';

const meta: Meta<typeof SurveyQuestionStep> = {
	title: 'Site/SurveyQuestionStep',
	component: SurveyQuestionStep,
	parameters: {
		// A part of the survey page's white panel, not a page: it stands on its own, with room around it.
		siteFrame: false,
		layout: 'padded',
		docs: {
			description: {
				component: 'One question of a survey being filled in at /enquete/: its title, and the field its kind answers with: cards to choose one, cards to tick several, two boxes for yes or no, a box per score with the words at the ends, a list (to search in when the question has a search) or a text box. The title names the field for a screen reader; a follow-up question has a small title.',
			},
		},
	},
	args: {
		question: {
			key: 'meetup',
			kind: 'single',
			title: 'Welke meetup lijkt je het leukst?',
			isRequired: true,
			items: ['Spelletjesmiddag', 'Samen naar de bios', 'Karaoke', 'Cosplay-fotoshoot', 'Picknick in het park'],
			hasOther: true,
			followUps: [],
		},
		answer: 0,
		onAnswerChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyQuestionStep>;

export const Default: Story = {};

export const Multiple: Story = {
	args: {
		question: {
			...DONE_QUESTION,
			maxChoices: 2,
		},
		answer: [0, 1],
	},
};

export const YesNo: Story = {
	args: {
		question: STAND_QUESTION,
		answer: 0,
	},
};

export const Rating: Story = {
	args: {
		question: SCORE_QUESTION,
		answer: 4,
	},
};

export const List: Story = {
	args: {
		question: PROVINCE_QUESTION,
		answer: undefined,
	},
};

export const Open: Story = {
	args: {
		question: REMARK_QUESTION,
		answer: 'De stand was super gezellig!',
	},
};

export const FollowUp: Story = {
	args: {
		question: BETTER_QUESTION,
		answer: 'Meer plek om te zitten',
	},
};
