// Storybook stories for SurveyPage: a sent survey at its results (Default), its "Vragen" tab (Questions), its "Wie" tab
// (People), a draft in its editor (Draft), a survey that does not exist (Missing), and the page when loading fails
// (Failed). Mock Service Worker answers the survey, its questions, its numbers and the first open answers.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { SurveyNumbers } from '@/data/surveys/surveys';
import type { Tables } from '@/types/database.types';

import SurveyPage from './SurveyPage';

// A sent survey that still takes answers (it closes far ahead), as the surveys table gives it.
export const SURVEY: Tables<'surveys'> = {
	id: 12,
	title: 'Wat wil je volgend jaar doen?',
	status: 'open',
	closes_on: '2099-01-31',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	response_count: 612,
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
	sent_at: null,
	sent_by: null,
};

// The question with one choice, the first of the survey, as the survey_questions table gives it.
export const CHOICE_QUESTION: Tables<'survey_questions'> = {
	id: 31,
	survey_id: 12,
	position: 1,
	kind: 'single',
	title: 'Wat wil je volgend jaar doen?',
	items: ['Spelletjesmiddag', 'Samen naar de bios', 'Karaoke', 'Cosplay-fotoshoot', 'Picknick'],
	is_required: true,
};

// The open question, the last of the survey, which need not be answered.
export const OPEN_QUESTION: Tables<'survey_questions'> = {
	id: 34,
	survey_id: 12,
	position: 4,
	kind: 'open',
	title: 'Wat kunnen we beter doen?',
	items: [],
	is_required: false,
};

// The questions of the survey in order, as the survey_questions table gives them: one choice, more choices, a score and
// an open question that is not required.
export const QUESTIONS: Tables<'survey_questions'>[] = [
	CHOICE_QUESTION,
	{
		id: 32,
		survey_id: 12,
		position: 2,
		kind: 'multiple',
		title: 'Op welke dagen kun je?',
		items: ['Vrijdagavond', 'Zaterdag', 'Zondag'],
		is_required: true,
	},
	{
		id: 33,
		survey_id: 12,
		position: 3,
		kind: 'rating',
		title: 'Hoe vond je dit jaar?',
		items: [],
		is_required: true,
	},
	OPEN_QUESTION,
];

// Every answer to the open question, in the order they came in, as the survey_answers table gives them; one says no
// more than "nee", so it is no idea.
export const OPEN_ANSWERS = [
	{ text_answer: 'Meer meetups in het oosten van het land.' },
	{ text_answer: 'Een karaoke-avond met alleen anime-openings.' },
	{ text_answer: 'Mijn trein naar huis gaat om 15:30, dus graag eerder beginnen.' },
	{ text_answer: 'Een cosplay-workshop voor beginners.' },
	{ text_answer: 'Nee' },
	{ text_answer: 'Vaker een quiz, die was super.' },
	{ text_answer: 'Een plek op de con waar je even rustig kunt zitten.' },
	{ text_answer: 'Meer online avonden in de winter.' },
	{ text_answer: 'Een tekenwedstrijd met een thema per maand.' },
	{ text_answer: 'De meetups wat vaker in het weekend.' },
	{ text_answer: 'Een ruilhoek voor manga op de stand.' },
	{ text_answer: 'Samen een con bezoeken buiten Nederland.' },
];

// The first three answers, which the results show under the open question.
export const FIRST_ANSWERS = OPEN_ANSWERS.slice(0, 3);

// What survey_results() gives (jsonb, one object): how many answered of how many members, the two who answered with a
// name, and per question how many answered and picked each choice or score.
export const NUMBERS: SurveyNumbers = {
	responses: 612,
	members: 4512,
	anonymous: 610,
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
	questions: [
		{
			id: 31,
			answered: 612,
			counts: [233, 147, 104, 86, 42],
		},
		{
			id: 32,
			answered: 598,
			counts: [120, 410, 300],
		},
		{
			id: 33,
			answered: 600,
			counts: [12, 30, 98, 260, 200],
		},
		{
			id: 34,
			answered: OPEN_ANSWERS.length,
			counts: [],
		},
	],
};

// What a sent survey's page asks: the survey (.maybeSingle(), so a list), its questions, its numbers and the first
// answers to its open question.
export const SURVEY_ANSWERS = [
	http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
	http.get('*/rest/v1/survey_questions', () => HttpResponse.json(QUESTIONS)),
	http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
	http.get('*/rest/v1/survey_answers', () => HttpResponse.json(FIRST_ANSWERS)),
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
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json(QUESTIONS)),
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
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
