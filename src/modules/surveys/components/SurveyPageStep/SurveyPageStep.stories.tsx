// Storybook stories for SurveyPageStep: the page about the stand, where a 2 opens "Wat kan beter?" under the score
// (Default), and the last page, where Nee and a filled-in remark each open their follow-up question (LastPage). The
// survey here is the one the fill-in page's stories go through.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { LAST_PAGE, STAND_PAGE } from '@/modules/surveys/surveysStoryData';

import SurveyPageStep from './SurveyPageStep';

import '@/modules/surveys/components/SurveyQuestionStep/SurveyQuestionStep.scss';
import './SurveyPageStep.scss';

const meta: Meta<typeof SurveyPageStep> = {
	title: 'Site/SurveyPageStep',
	component: SurveyPageStep,
	parameters: {
		// A part of the survey page's white panel, not a page: it stands on its own, with room around it.
		siteFrame: false,
		layout: 'padded',
		docs: {
			description: {
				component: 'One page of a survey being filled in at /enquete/: its questions under each other on one screen, each with the follow-up questions its answer opens in a tinted box under it.',
			},
		},
	},
	args: {
		page: STAND_PAGE,
		answers: {
			score: 2,
			'score-better': 'Meer plek om te zitten',
			done: [0, 1],
		},
		choiceOrders: {},
		onAnswerChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SurveyPageStep>;

export const Default: Story = {};

export const LastPage: Story = {
	args: {
		page: LAST_PAGE,
		answers: {
			return: 2,
			province: 3,
			remark: 'De stand was super gezellig!',
		},
	},
};
