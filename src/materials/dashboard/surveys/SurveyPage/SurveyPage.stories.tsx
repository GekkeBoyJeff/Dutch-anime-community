// Storybook stories for SurveyPage: a sent survey at its results (Default), its "Vragen" tab (Questions), its "Wie" tab
// (People), a draft in its editor (Draft), a survey that does not exist (Missing), and the page when loading fails
// (Failed). Mock Service Worker answers the survey with its pages, its numbers and the first open answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { SurveyNumbers } from '@/data/surveys/surveys';
import type { StoredSurveyPage, SurveyQuestion } from '@/lib/surveys/surveyPages';
import type { Tables } from '@/types/database.types';

import SurveyPage from './SurveyPage';

// The question with one choice, the first of the survey, as its page stores it.
export const CHOICE_QUESTION: SurveyQuestion = {
	key: 'activity',
	kind: 'single',
	title: 'Wat wil je volgend jaar doen?',
	items: ['Spelletjesmiddag', 'Samen naar de bios', 'Karaoke', 'Cosplay-fotoshoot', 'Picknick'],
	isRequired: true,
	followUps: [],
};

// The open question, the last of the survey, which need not be answered.
export const OPEN_QUESTION: SurveyQuestion = {
	key: 'better',
	kind: 'open',
	title: 'Wat kunnen we beter doen?',
	items: [],
	isRequired: false,
	isLong: true,
	maxLength: 2000,
	followUps: [],
};

// The questions of the survey in order: one choice, more choices, a score and an open question that is not required.
export const QUESTIONS: SurveyQuestion[] = [
	CHOICE_QUESTION,
	{
		key: 'days',
		kind: 'multiple',
		title: 'Op welke dagen kun je?',
		items: ['Vrijdagavond', 'Zaterdag', 'Zondag'],
		isRequired: true,
		followUps: [],
	},
	{
		key: 'score',
		kind: 'rating',
		title: 'Hoe vond je dit jaar?',
		items: [],
		isRequired: true,
		scaleMax: 5,
		followUps: [],
	},
	OPEN_QUESTION,
];

// The survey's pages as surveys.pages stores them: each question on a page of its own.
export const PAGES: StoredSurveyPage[] = QUESTIONS.map((question) => ({
	key: `page-${question.key}`,
	title: '',
	questions: [question],
}));

// A sent survey that still takes answers (it closes far ahead), as the surveys table gives it.
export const SURVEY: Tables<'surveys'> = {
	id: 12,
	title: 'Wat wil je volgend jaar doen?',
	status: 'open',
	closes_on: '2099-01-31',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	pages: PAGES,
	response_count: 612,
	audience: 'everyone',
	audience_count: 4380,
	event_id: null,
	created_at: '2026-11-28T10:00:00Z',
	created_by: 1,
	sent_at: '2026-12-01T18:00:00Z',
	sent_by: 1,
};

// A draft with the same questions, not sent yet.
export const DRAFT_SURVEY: Tables<'surveys'> = {
	...SURVEY,
	id: 13,
	title: 'Hoe was de meetup?',
	status: 'draft',
	fill_modes: ['anonymous'],
	response_count: 0,
	audience: null,
	audience_count: null,
	sent_at: null,
	sent_by: null,
};

// Every answer to the open question, as survey_open_answers() gives them to edit access, in the order of the
// responses; one says no more than "nee".
export const OPEN_ANSWERS = [
	'Meer meetups in het oosten van het land.',
	'Een karaoke-avond met alleen anime-openings.',
	'Mijn trein naar huis gaat om 15:30, dus graag eerder beginnen.',
	'Een cosplay-workshop voor beginners.',
	'Nee',
	'Vaker een quiz, die was super.',
	'Een plek op de con waar je even rustig kunt zitten.',
	'Meer online avonden in de winter.',
	'Een tekenwedstrijd met een thema per maand.',
	'De meetups wat vaker in het weekend.',
	'Een ruilhoek voor manga op de stand.',
	'Samen een con bezoeken buiten Nederland.',
].map((text) => ({
	text,
	opened_by: null,
	mode: 'anonymous',
	name: null,
}));

// The first three answers, which the results show under the open question, as survey_open_answers() gives them.
export const FIRST_ANSWERS = {
	total: OPEN_ANSWERS.length,
	answers: OPEN_ANSWERS.slice(0, 3),
};

// What survey_results() gives (jsonb, one object): how many answered of how many members, how, the two who answered
// with a name, per page how many saw it, and per question how many answered and picked each choice or score.
export const NUMBERS: SurveyNumbers = {
	responses: 612,
	complete: 598,
	modes: {
		anonymous: 610,
		discord_name: 1,
		account: 1,
	},
	members: 4512,
	audience_count: 4380,
	people: [
		{
			response: 'response-1',
			name: 'Second Member',
			mode: 'discord_name',
		},
		{
			response: 'response-2',
			name: 'Third Member',
			mode: 'account',
		},
	],
	pages: PAGES.map((page) => ({
		key: page.key,
		people: 612,
	})),
	questions: [
		{
			key: 'activity',
			answered: 612,
			counts: [233, 147, 104, 86, 42],
		},
		{
			key: 'days',
			answered: 598,
			counts: [120, 410, 300],
		},
		{
			key: 'score',
			answered: 600,
			counts: [12, 30, 98, 260, 200],
		},
		{
			key: 'better',
			answered: OPEN_ANSWERS.length,
			counts: [],
		},
	],
};

// What a sent survey's page asks: the survey with its pages (.maybeSingle(), so a list), its numbers and the first
// answers to its open question.
export const SURVEY_ANSWERS = [
	http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
	http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
	http.post('*/rest/v1/rpc/survey_open_answers', () => HttpResponse.json(FIRST_ANSWERS)),
];

const meta: Meta<typeof SurveyPage> = {
	title: 'Dashboard/Surveys/SurveyPage',
	component: SurveyPage,
	// The rows and answers are shared data, not stories: the other stories of the surveys answer with them too.
	excludeStories: [
		'SURVEY',
		'DRAFT_SURVEY',
		'CHOICE_QUESTION',
		'OPEN_QUESTION',
		'QUESTIONS',
		'PAGES',
		'OPEN_ANSWERS',
		'FIRST_ANSWERS',
		'NUMBERS',
		'SURVEY_ANSWERS',
	],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/enquete/',
				query: { id: '12' },
			},
		},
		msw: SURVEY_ANSWERS,
		docs: {
			description: {
				component: 'One survey under "Inhoud › Enquêtes": a draft opens in its editor, with "Voorbeeld" and "Versturen"; a sent survey at its results, in three tabs ("Resultaten", "Vragen", "Wie"), with "Exporteren" and, while it runs, "Sluiten".',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyPage>;

export const Default: Story = {};

export const Questions: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '12',
					deel: 'vragen',
				},
			},
		},
	},
};

export const People: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '12',
					deel: 'wie',
				},
			},
		},
	},
};

export const Draft: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '13' },
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([DRAFT_SURVEY])),
		],
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
