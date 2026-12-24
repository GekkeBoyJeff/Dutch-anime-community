// Storybook stories for SurveyPage: a sent survey at its results, page by page with every kind of question, its rule
// and its follow-up questions (Default), the results filtered in the address on who said Nee to "Kom je volgend jaar
// weer?" (Filtered), its "Vragen" tab (Questions), its "Wie" tab (People), a draft, which leads to its editor (Draft), a
// survey that does not exist (Missing), and the page when loading fails (Failed). Mock Service
// Worker answers the survey with its pages, its numbers and the first answers to each open question.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { SurveyQuestion } from '@/modules/surveys/lib/surveyPages';
import { DRAFT_SURVEY, NUMBERS, OPEN_ANSWERS, PAGES, SURVEY, toAnonymousAnswer } from '@/modules/surveys/surveysStoryData';
import type { StoryOpenAnswer } from '@/modules/surveys/surveysStoryData';

import SurveyPage from './SurveyPage';

// The questions of the survey in order.
export const QUESTIONS: SurveyQuestion[] = PAGES.flatMap((page) => page.questions);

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
		'QUESTIONS',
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
