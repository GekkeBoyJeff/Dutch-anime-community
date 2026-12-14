// Storybook stories for SurveyEditorPage: a draft after a con with three pages, a rule that skips the second page and
// follow-up questions (Default), the same draft once the first question became an open question, so the rule no longer
// holds and "Versturen" waits (RuleNoLongerHolds), a new draft without questions (Empty), a survey that was sent already
// (Sent), one that does not exist (Missing), and the editor when loading fails (Failed). Mock Service Worker answers
// the survey, its saves, the con's name and the size of its staff for "Versturen", and sending. The canvas shows from
// the desktop width up; pick the phone in the toolbar for the list.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { findSurveyProblems } from '@/lib/surveys/findSurveyProblems';
import type { StoredSurveyPage } from '@/lib/surveys/surveyPages';
import { DRAFT_SURVEY, SURVEY } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';
import type { Tables } from '@/types/database.types';

import SurveyEditorPage from './SurveyEditorPage';

// The pages of a survey after a con: "Over jou" with a yes-or-no question; "De stand", which only those who said Ja see,
// with a score and more choices, each with a follow-up question; and "Volgend jaar" with one choice, a list and an open
// question, the last with a follow-up question when it is filled in.
export const EDITOR_PAGES: StoredSurveyPage[] = [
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
			{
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
			},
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
			{
				key: 'anything-else',
				kind: 'open',
				title: 'Nog iets kwijt?',
				isRequired: false,
				items: [],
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
			},
		],
	},
];

// The same pages after the first question became an open question: "Ja" and "Nee" are gone, so the rule of the second
// page no longer holds.
export const BROKEN_RULE_PAGES: StoredSurveyPage[] = EDITOR_PAGES.with(0, {
	...EDITOR_PAGES[0] as StoredSurveyPage,
	questions: [
		{
			key: 'at-stand',
			kind: 'open',
			title: 'Was je bij de stand van DAC?',
			isRequired: true,
			items: [],
			isLong: true,
			followUps: [],
		},
	],
});

// What no longer holds in those pages: the rule of the second page.
export const BROKEN_RULE_PROBLEMS = findSurveyProblems(BROKEN_RULE_PAGES);

// The draft as the surveys table gives it, with the pages above, about a con and open to every way of filling in.
export const EDITOR_SURVEY: Tables<'surveys'> = {
	...DRAFT_SURVEY,
	id: 14,
	event_id: 31,
	title: 'Hoe was Dutch Comic Con zomer?',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	closes_on: '2099-11-30',
	pages: EDITOR_PAGES,
};

// What the editor asks: the survey (.maybeSingle(), so a list), and what its buttons send: the pages and the settings
// as they are saved, for "Versturen" the con's name (.single(), so one object) and the size of its staff, and sending.
const answerEditor = (surveys: Tables<'surveys'>[]) => [
	http.get('*/rest/v1/surveys', () => HttpResponse.json(surveys)),
	http.patch('*/rest/v1/surveys', () => new HttpResponse(null, { status: 204 })),
	http.get('*/rest/v1/events', () => HttpResponse.json({ name: 'Dutch Comic Con zomer' })),
	http.post('*/rest/v1/rpc/count_staff', () => HttpResponse.json(38)),
	http.post('*/rest/v1/rpc/send_survey', () => new HttpResponse(null, { status: 204 })),
];

const meta: Meta<typeof SurveyEditorPage> = {
	title: 'Dashboard/Surveys/SurveyEditorPage',
	component: SurveyEditorPage,
	// The survey and its pages are shared data, not stories: the stories of the canvas, the list and the fields use them.
	excludeStories: ['EDITOR_PAGES', 'BROKEN_RULE_PAGES', 'BROKEN_RULE_PROBLEMS', 'EDITOR_SURVEY'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/enquetes/bewerken/',
				query: { id: '14' },
			},
		},
		msw: answerEditor([EDITOR_SURVEY]),
		docs: {
			description: {
				component: 'The editor of a survey draft over the whole screen: a bar with the way back, the title, whether it is saved, "Doorlopen" and "Versturen"; from the desktop width the pages on a canvas, below it the pages as a list. Every change is saved a moment after it is made, and can be taken back.',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyEditorPage>;

export const Default: Story = {};

export const RuleNoLongerHolds: Story = {
	parameters: {
		msw: answerEditor([
			{
				...EDITOR_SURVEY,
				pages: BROKEN_RULE_PAGES,
			},
		]),
	},
};

export const Empty: Story = {
	parameters: {
		msw: answerEditor([
			{
				...EDITOR_SURVEY,
				title: 'Nieuwe enquête',
				pages: [],
			},
		]),
	},
};

export const Sent: Story = {
	parameters: {
		msw: answerEditor([
			{
				...SURVEY,
				id: 14,
			},
		]),
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: answerEditor([]),
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
