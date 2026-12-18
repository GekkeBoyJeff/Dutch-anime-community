// Storybook stories for SurveyPageStep: the page about the stand, where a 2 opens "Wat kan beter?" under the score
// (Default), and the last page, where Nee and a filled-in remark each open their follow-up question (LastPage). The
// survey here is the one the fill-in page's stories go through.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { StoredSurveyPage, SurveyFollowUp, SurveyQuestion } from '@/modules/surveys/lib/surveyPages';

import SurveyPageStep from './SurveyPageStep';

import '@/modules/surveys/components/SurveyQuestionStep/SurveyQuestionStep.scss';
import './SurveyPageStep.scss';

// Yes or no, on the first page; the second page shows only after Ja.
export const STAND_QUESTION: SurveyQuestion = {
	key: 'stand',
	kind: 'yes_no',
	title: 'Was je bij de stand van DAC?',
	isRequired: true,
	items: ['Ja', 'Nee'],
	followUps: [],
};

// The follow-up question a 1 or a 2 opens under the score.
export const BETTER_QUESTION: SurveyFollowUp = {
	key: 'score-better',
	kind: 'open',
	title: 'Wat kan beter?',
	isRequired: true,
	items: [],
	maxLength: 500,
	showWhen: {
		operator: 'is',
		values: [1, 2],
	},
};

// A score from 1 to 5 with the words at its ends.
export const SCORE_QUESTION: SurveyQuestion = {
	key: 'score',
	kind: 'rating',
	title: 'Hoe vond je de stand?',
	isRequired: true,
	items: [],
	scaleMax: 5,
	lowLabel: 'Niks aan',
	highLabel: 'Geweldig',
	followUps: [BETTER_QUESTION],
};

// Several choices with "Iets anders", which opens "Wat nog meer?".
export const DONE_QUESTION: SurveyQuestion = {
	key: 'done',
	kind: 'multiple',
	title: 'Wat heb je gedaan?',
	isRequired: true,
	items: ['De fotobooth', 'Pictionary', 'Merch gekocht'],
	hasOther: true,
	followUps: [
		{
			key: 'done-other',
			kind: 'open',
			title: 'Wat nog meer?',
			isRequired: true,
			items: [],
			maxLength: 200,
			showWhen: {
				operator: 'is',
				values: [3],
			},
		},
	],
};

// One choice; Nee opens "Waarom niet?".
const RETURN_QUESTION: SurveyQuestion = {
	key: 'return',
	kind: 'single',
	title: 'Kom je volgend jaar weer?',
	isRequired: true,
	items: ['Ja', 'Misschien', 'Nee'],
	followUps: [
		{
			key: 'return-why',
			kind: 'open',
			title: 'Waarom niet?',
			isRequired: false,
			items: [],
			maxLength: 500,
			showWhen: {
				operator: 'is',
				values: [2],
			},
		},
	],
};

// A list of the twelve provinces with a search, which need not be answered.
export const PROVINCE_QUESTION: SurveyQuestion = {
	key: 'province',
	kind: 'list',
	title: 'Waar woon je?',
	isRequired: false,
	items: [
		'Drenthe',
		'Flevoland',
		'Friesland',
		'Gelderland',
		'Groningen',
		'Limburg',
		'Noord-Brabant',
		'Noord-Holland',
		'Overijssel',
		'Utrecht',
		'Zeeland',
		'Zuid-Holland',
	],
	hasSearch: true,
	followUps: [],
};

// An open question of several lines, which need not be answered; filled in, it opens a yes or no.
export const REMARK_QUESTION: SurveyQuestion = {
	key: 'remark',
	kind: 'open',
	title: 'Nog iets kwijt?',
	isRequired: false,
	items: [],
	isLong: true,
	maxLength: 2000,
	followUps: [
		{
			key: 'remark-mail',
			kind: 'yes_no',
			title: 'Mogen we je hierover mailen?',
			isRequired: false,
			items: ['Ja, graag', 'Liever niet'],
			showWhen: {
				operator: 'filled',
				values: [],
			},
		},
	],
};

// The page about the stand, which shows only after Ja on the first page; after Nee the member goes on to the last.
const STAND_PAGE: StoredSurveyPage = {
	key: 'the-stand',
	title: 'De stand',
	rule: {
		conditions: [
			{
				questionKey: 'stand',
				operator: 'is',
				values: [0],
			},
		],
		otherwisePageKey: 'next-year',
	},
	questions: [SCORE_QUESTION, DONE_QUESTION],
};

// The last page, about next year.
const LAST_PAGE: StoredSurveyPage = {
	key: 'next-year',
	title: 'Volgend jaar',
	questions: [RETURN_QUESTION, PROVINCE_QUESTION, REMARK_QUESTION],
};

// The survey's three pages as surveys.pages stores them.
export const SURVEY_PAGES: StoredSurveyPage[] = [
	{
		key: 'about-you',
		title: 'Over jou',
		questions: [STAND_QUESTION],
	},
	STAND_PAGE,
	LAST_PAGE,
];

const meta: Meta<typeof SurveyPageStep> = {
	title: 'Site/SurveyPageStep',
	component: SurveyPageStep,
	excludeStories: ['STAND_QUESTION', 'BETTER_QUESTION', 'SCORE_QUESTION', 'DONE_QUESTION', 'PROVINCE_QUESTION', 'REMARK_QUESTION', 'SURVEY_PAGES'],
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
