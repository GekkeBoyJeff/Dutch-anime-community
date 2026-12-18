// Storybook stories for SurveyEditorPage: a draft after a con with three pages, a rule that skips the second page and
// follow-up questions (Default), the same draft once the first question became an open question, so the rule no longer
// holds and "Versturen" waits (RuleNoLongerHolds), a new draft without questions (Empty), a survey that was sent already
// (Sent), one that does not exist (Missing), and the editor when loading fails (Failed). Mock Service Worker answers
// the survey, its saves, the con's name and the size of its staff for "Versturen", and sending. The canvas shows from
// the desktop width up; pick the phone in the toolbar for the list.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { findSurveyProblems } from '@/modules/surveys/lib/findSurveyProblems';
import type { StoredSurveyPage } from '@/modules/surveys/lib/surveyPages';
import { DRAFT_SURVEY, PAGES, SURVEY } from '@/modules/surveys/pages/SurveyPage/SurveyPage.stories';
import type { Tables } from '@/types/database.types';

import SurveyEditorPage from './SurveyEditorPage';

// The pages of the survey after a con (PAGES), after the first question became an open question: "Ja" and "Nee" are
// gone, so the rule of the second page no longer holds.
export const BROKEN_RULE_PAGES: StoredSurveyPage[] = PAGES.with(0, {
	...PAGES[0] as StoredSurveyPage,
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

// The draft as the surveys table gives it, with the pages of the survey after a con (PAGES), about a con and open to
// every way of filling in.
export const EDITOR_SURVEY: Tables<'surveys'> = {
	...DRAFT_SURVEY,
	id: 14,
	event_id: 31,
	title: 'Hoe was Dutch Comic Con zomer?',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	closes_on: '2099-11-30',
	pages: PAGES,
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
	excludeStories: ['BROKEN_RULE_PAGES', 'BROKEN_RULE_PROBLEMS', 'EDITOR_SURVEY'],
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
