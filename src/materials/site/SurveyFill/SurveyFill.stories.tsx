// Storybook stories for SurveyFill: a sent survey that takes answers, with the three ways to fill it in (Default), a draft
// opened as the editors' preview (Draft), a survey that is closed (Closed), one that does not exist (Missing), and the
// page when loading fails (Failed). Mock Service Worker answers the survey and its questions. In Default, "Beginnen"
// leads through the four kinds of question, and "Versturen" is answered, so the page ends at "Bedankt!". Storybook
// keeps no session, so the states of a signed-in member (own answers to change, already filled in) do not show.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { DRAFT_SURVEY, QUESTIONS, SURVEY } from '@/materials/dashboard/surveys/SurveyPage/SurveyPage.stories';

import SurveyFill from './SurveyFill';

import './SurveyFill.scss';

// The survey with only the columns the page reads (`id, title, status, fill_modes, closes_on`), as a list: it is read
// with .maybeSingle().
const OPEN_SURVEY = {
	id: SURVEY.id,
	title: SURVEY.title,
	status: SURVEY.status,
	fill_modes: SURVEY.fill_modes,
	closes_on: SURVEY.closes_on,
};

const meta: Meta<typeof SurveyFill> = {
	title: 'Site/SurveyFill',
	component: SurveyFill,
	parameters: {
		layout: 'fullscreen',
		// The page draws its own frame (the page background, the logo, the white panel), not the site's.
		siteFrame: false,
		nextjs: {
			navigation: {
				pathname: '/enquete/',
				query: { id: '12' },
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([OPEN_SURVEY])),
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json(QUESTIONS)),
			http.post('*/rest/v1/rpc/submit_survey_response', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: 'Filling in a survey at /enquete/?id=, for anyone with the link: first how (fully anonymous, with a Discord name, or signed in), then one question at a time, then "Bedankt!". A signed-in member can come back to change or remove their answers.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SurveyFill>;

export const Default: Story = {};

export const Draft: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '13' },
			},
		},
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([
				{
					id: DRAFT_SURVEY.id,
					title: DRAFT_SURVEY.title,
					status: DRAFT_SURVEY.status,
					fill_modes: DRAFT_SURVEY.fill_modes,
					closes_on: DRAFT_SURVEY.closes_on,
				},
			])),
			http.get('*/rest/v1/survey_questions', () => HttpResponse.json(QUESTIONS)),
		],
	},
};

export const Closed: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/surveys', () => HttpResponse.json([
				{
					...OPEN_SURVEY,
					status: 'closed',
				},
			])),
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
