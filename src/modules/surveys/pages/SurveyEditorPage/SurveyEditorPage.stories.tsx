// Storybook stories for SurveyEditorPage: a draft after a con with three pages, a rule that skips the second page and
// follow-up questions (Default), the same draft once the first question became an open question, so the rule no longer
// holds and "Versturen" waits (RuleNoLongerHolds), a new draft without questions (Empty), a survey that was sent already
// (Sent), one that does not exist (Missing), and the editor when loading fails (Failed). Mock Service Worker answers
// the survey, its saves, the con's name and the size of its staff for "Versturen", and sending. The canvas shows from
// the desktop width up; pick the phone in the toolbar for the list.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { BROKEN_RULE_PAGES, DRAFT_SURVEY, EDITOR_SURVEY, PAGES, SURVEY } from '@/modules/surveys/surveysStoryData';
import type { Tables } from '@/types/database.types';

import SurveyEditorPage from './SurveyEditorPage';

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
