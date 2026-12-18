// Storybook stories for SurveyPage: a sent survey at its results, page by page with every kind of question, its rule
// and its follow-up questions (Default), the results filtered in the address on who said Nee to "Kom je volgend jaar
// weer?" (Filtered), its "Vragen" tab (Questions), its "Wie" tab (People), a draft, which leads to its editor (Draft), a
// survey that does not exist (Missing), and the page when loading fails (Failed). Mock Service
// Worker answers the survey with its pages, its numbers and the first answers to each open question.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { SurveyNumbers } from '@/modules/surveys/data/surveys';
import type { StoredSurveyPage, SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import type { Tables } from '@/types/database.types';

import SurveyPage from './SurveyPage';

// A question with one choice, as "Wat leden willen" on Start shows the first of the newest survey.
export const CHOICE_QUESTION: SurveyQuestion = {
	key: 'activity',
	kind: 'single',
	title: 'Wat wil je volgend jaar doen?',
	items: ['Spelletjesmiddag', 'Samen naar de bios', 'Karaoke', 'Cosplay-fotoshoot', 'Picknick'],
	isRequired: true,
	followUps: [],
};

// The open question, the last of the survey, which need not be answered, with a yes-or-no follow-up question once it is
// filled in.
export const OPEN_QUESTION: SurveyQuestion = {
	key: 'anything-else',
	kind: 'open',
	title: 'Nog iets kwijt?',
	items: [],
	isRequired: false,
	isLong: true,
	followUps: [
		{
			key: 'may-mail',
			kind: 'yes_no',
			title: 'Mogen we je hierover mailen?',
			isRequired: false,
			items: ['Ja', 'Nee'],
			showWhen: {
				operator: 'filled',
				values: [],
			},
		},
	],
};

// The score on "De stand", with the open follow-up question "Wat kan beter?" for who gave a 1 or a 2.
export const SCORE_QUESTION: SurveyQuestion = {
	key: 'stand-score',
	kind: 'rating',
	title: 'Hoe vond je de stand?',
	isRequired: true,
	items: [],
	scaleMax: 5,
	lowLabel: 'Niks aan',
	highLabel: 'Geweldig',
	followUps: [
		{
			key: 'stand-better',
			kind: 'open',
			title: 'Wat kan beter?',
			isRequired: true,
			items: [],
			isLong: true,
			showWhen: {
				operator: 'is',
				values: [1, 2],
			},
		},
	],
};

// The pages of the survey after a con, as surveys.pages stores them: "Over jou" with a yes-or-no question; "De stand",
// which only those who said Ja see, with a score and more choices, each with a follow-up question; and "Volgend jaar"
// with one choice and its follow-up question, a list of the twelve provinces and the open question.
export const PAGES: StoredSurveyPage[] = [
	{
		key: 'about-you',
		title: 'Over jou',
		questions: [
			{
				key: 'at-stand',
				kind: 'yes_no',
				title: 'Was je bij de stand van DAC?',
				isRequired: true,
				items: ['Ja', 'Nee'],
				followUps: [],
			},
		],
	},
	{
		key: 'the-stand',
		title: 'De stand',
		rule: {
			conditions: [
				{
					questionKey: 'at-stand',
					operator: 'is',
					values: [0],
				},
			],
		},
		questions: [
			SCORE_QUESTION,
			{
				key: 'stand-done',
				kind: 'multiple',
				title: 'Wat heb je gedaan?',
				isRequired: false,
				items: ['De fotobooth', 'Pictionary', 'Merch gekocht'],
				hasOther: true,
				followUps: [
					{
						key: 'stand-done-more',
						kind: 'open',
						title: 'Wat nog meer?',
						isRequired: true,
						items: [],
						isLong: false,
						maxLength: 200,
						showWhen: {
							operator: 'is',
							values: [3],
						},
					},
				],
			},
		],
	},
	{
		key: 'next-year',
		title: 'Volgend jaar',
		questions: [
			{
				key: 'come-again',
				kind: 'single',
				title: 'Kom je volgend jaar weer?',
				isRequired: true,
				items: ['Ja', 'Misschien', 'Nee'],
				followUps: [
					{
						key: 'why-not',
						kind: 'open',
						title: 'Waarom niet?',
						isRequired: false,
						items: [],
						isLong: true,
						showWhen: {
							operator: 'is',
							values: [2],
						},
					},
				],
			},
			{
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
			},
			OPEN_QUESTION,
		],
	},
];

// The questions of the survey in order.
export const QUESTIONS: SurveyQuestion[] = PAGES.flatMap((page) => page.questions);

// A sent survey that still takes answers (it closes far ahead), pushed to every member who has the app, as the surveys
// table gives it.
export const SURVEY: Tables<'surveys'> = {
	id: 12,
	title: 'Wat wil je volgend jaar doen?',
	status: 'open',
	closes_on: '2099-01-31',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	pages: PAGES,
	response_count: 214,
	audience: 'everyone',
	audience_count: 1240,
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

// One answer to an open question as survey_open_answers() gives it to edit access: with the name for a Discord name
// and for who logged in, and under a follow-up question the answer above it that opened it.
type StoryOpenAnswer = {
	text: string;
	opened_by: number | null;
	mode: Tables<'survey_responses'>['mode'];
	name: string | null;
};

const toAnonymousAnswer = (text: string): StoryOpenAnswer => ({
	text,
	opened_by: null,
	mode: 'anonymous',
	name: null,
});

// Every answer to the open question, in the order of the responses; one says no more than "nee", two carry a name.
export const OPEN_ANSWERS: StoryOpenAnswer[] = [
	{
		text: 'Dank jullie wel, ik heb drie nieuwe vrienden gemaakt bij Pictionary!',
		opened_by: null,
		mode: 'discord_name',
		name: 'second.member',
	},
	toAnonymousAnswer('Kunnen jullie ook iets doen op een andere con?'),
	toAnonymousAnswer('De fotobooth met de lantaarns was zo mooi, mijn foto hangt boven mijn bed.'),
	{
		text: 'Ik wil volgend jaar helpen bij de stand.',
		opened_by: null,
		mode: 'account',
		name: 'Third Member',
	},
	toAnonymousAnswer('Meer meetups in het oosten van het land graag.'),
	toAnonymousAnswer('De mascotte als knuffel verkopen alsjeblieft.'),
	toAnonymousAnswer('Nee'),
	toAnonymousAnswer('Vaker een quiz, die was super.'),
	toAnonymousAnswer('Een plek op de con waar je even rustig kunt zitten.'),
	toAnonymousAnswer('Meer online avonden in de winter.'),
	toAnonymousAnswer('Een tekenwedstrijd met een thema per maand.'),
	toAnonymousAnswer('Een ruilhoek voor manga op de stand.'),
];

// An answer to "Wat kan beter?" with the score that opened it.
const toScoreAnswer = (text: string, score: number): StoryOpenAnswer => ({
	...toAnonymousAnswer(text),
	opened_by: score,
});

// The answers to each open question and open follow-up question, by its key. The eleven under "Wat kan beter?" each say
// the score that opened it, four a 1 and seven a 2; two carry a name.
const OPEN_ANSWERS_BY_KEY: Record<string, StoryOpenAnswer[]> = {
	'anything-else': OPEN_ANSWERS,
	'stand-better': [
		toScoreAnswer('Meer plek om te zitten, na een uur lopen wil je even zitten.', 2),
		toScoreAnswer('De rij voor de fotobooth was echt te lang.', 2),
		toScoreAnswer('Het was moeilijk te vinden, hang een bord hoger op.', 1),
		toScoreAnswer('Pictionary was leuk maar je kon de tekeningen niet goed zien.', 2),
		{
			text: 'Meer merch in kleinere maten.',
			opened_by: 2,
			mode: 'discord_name',
			name: 'second.member',
		},
		toScoreAnswer('Iemand die uitlegt wat DAC eigenlijk is, ik wist het niet.', 1),
		toScoreAnswer('Te druk op zaterdag, op zondag was het fijner.', 2),
		toScoreAnswer('Muziek iets zachter, je kon elkaar niet verstaan.', 1),
		{
			text: 'De prijzen van de merch stonden er niet bij.',
			opened_by: 2,
			mode: 'account',
			name: 'Third Member',
		},
		toScoreAnswer('Langer open op zondag, om vier uur was het al dicht.', 2),
		toScoreAnswer('Een plek om je tas neer te zetten.', 1),
	],
	'stand-done-more': [
		'Een praatje met de mascotte.',
		'Stickers geruild met de mensen achter me.',
	].map(toAnonymousAnswer),
	'why-not': [
		'Ik ga verhuizen naar het buitenland.',
		'Te duur, de kaartjes zijn weer duurder geworden.',
	].map(toAnonymousAnswer),
};

// survey_open_answers() for any open question, as a card or the page of one question asks it: the answers to that
// question that the answer above opened (opened_by, when it asks) and that hold the searched text in any case, from
// where it asks (skip, size), with how many match. With filters, every other answer counts, as if half of those who
// answered gave the filtered answers.
export const OPEN_ANSWER_PAGES = http.post('*/rest/v1/rpc/survey_open_answers', async ({ request }) => {
	const { question_key: questionKey, filters, opened_by: openedBy, search, skip, size } = await request.json() as {
		question_key: string;
		filters: unknown[];
		opened_by?: number;
		search: string | null;
		skip: number;
		size: number;
	};
	const searched = (search ?? '').trim().toLowerCase();
	const answers = OPEN_ANSWERS_BY_KEY[questionKey] ?? [];
	const counted = filters.length > 0 ? answers.filter((_, place) => place % 2 === 0) : answers;
	const matching = counted.filter((answer) => (openedBy === undefined || answer.opened_by === openedBy) && answer.text.toLowerCase().includes(searched));

	return HttpResponse.json({
		total: matching.length,
		answers: matching.slice(skip, skip + size),
	});
});

// What survey_results() gives (jsonb, one object): how many answered of how many got it, how, the two who answered
// with a name, per page how many saw it (the 62 who said Nee skipped "De stand"), and per question and follow-up
// question how many answered and gave each answer.
export const NUMBERS: SurveyNumbers = {
	responses: 214,
	complete: 197,
	modes: {
		anonymous: 131,
		discord_name: 64,
		account: 19,
	},
	members: 4512,
	audience_count: 1240,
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
	pages: [
		{
			key: 'about-you',
			people: 214,
		},
		{
			key: 'the-stand',
			people: 152,
		},
		{
			key: 'next-year',
			people: 200,
		},
	],
	questions: [
		{
			key: 'at-stand',
			answered: 214,
			counts: [152, 62],
		},
		{
			key: 'stand-score',
			answered: 152,
			counts: [4, 7, 18, 53, 70],
		},
		{
			key: 'stand-better',
			answered: 11,
			counts: [],
		},
		{
			key: 'stand-done',
			answered: 148,
			counts: [103, 82, 47, 18],
		},
		{
			key: 'stand-done-more',
			answered: 18,
			counts: [],
		},
		{
			key: 'come-again',
			answered: 200,
			counts: [128, 52, 20],
		},
		{
			key: 'why-not',
			answered: 14,
			counts: [],
		},
		{
			key: 'province',
			answered: 185,
			counts: [2, 4, 4, 21, 3, 6, 26, 37, 7, 29, 2, 44],
		},
		{
			key: 'anything-else',
			answered: OPEN_ANSWERS.length,
			counts: [],
		},
		{
			key: 'may-mail',
			answered: 12,
			counts: [7, 5],
		},
	],
};

// What a sent survey's page asks: the survey with its pages (.maybeSingle(), so a list), its numbers and the first
// answers to each open question.
export const SURVEY_ANSWERS = [
	http.get('*/rest/v1/surveys', () => HttpResponse.json([SURVEY])),
	http.post('*/rest/v1/rpc/survey_results', () => HttpResponse.json(NUMBERS)),
	OPEN_ANSWER_PAGES,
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
		'SCORE_QUESTION',
		'QUESTIONS',
		'PAGES',
		'OPEN_ANSWERS',
		'NUMBERS',
		'OPEN_ANSWER_PAGES',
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
				component: 'One sent survey under "Inhoud › Enquêtes": its results, in three tabs ("Resultaten", "Vragen" with its pages, "Wie"), with "Exporteren" and, while it runs, "Sluiten". A draft leads to its editor.',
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

export const Filtered: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '12',
					filter: 'come-again:is:2',
				},
			},
		},
	},
};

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
