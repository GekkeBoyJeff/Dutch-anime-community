// Storybook stories for SurveyFill: a sent survey on three pages that takes answers, with the three ways to fill it in
// (Default), a draft opened as the editors' preview (Draft), a survey that is closed (Closed), one that does not exist
// (Missing), and the page when loading fails (Failed). Mock Service Worker answers the survey with its pages, and
// "Versturen", so the page ends at "Bedankt!". SkippedPage goes through it: Nee on the first page skips the second, so
// the last is "Pagina 2 van 2". A follow-up question opening shows in SurveyPageStep's stories. Storybook keeps no
// session, so the states of a signed-in member (own answers to change, already filled in) do not show.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { expect } from 'storybook/test';

import { SURVEY_PAGES } from '@/materials/site/SurveyPageStep/SurveyPageStep.stories';

import SurveyFill from './SurveyFill';

import '@/materials/site/SurveyPageStep/SurveyPageStep.scss';
import '@/materials/site/SurveyQuestionStep/SurveyQuestionStep.scss';
import './SurveyFill.scss';

// The survey with only the columns the page reads (`id, title, status, fill_modes, closes_on, pages`): a sent survey
// that closes far ahead. It is answered as a list, because it is read with .maybeSingle().
const OPEN_SURVEY = {
	id: 12,
	title: 'Hoe was de con?',
	status: 'open',
	fill_modes: ['anonymous', 'discord_name', 'account'],
	closes_on: '2099-01-31',
	pages: SURVEY_PAGES,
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
			http.post('*/rest/v1/rpc/submit_survey_response', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: 'Filling in a survey at /enquete/?id=, for anyone with the link: first how (fully anonymous, with a Discord name, or signed in), then page by page, the pages an earlier answer skips left out, then "Bedankt!". A follow-up question opens under the answer that asks for it. A signed-in member can come back to change or remove their answers.',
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

export const SkippedPage: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Beginnen' }));
		await userEvent.click(canvas.getByRole('radio', { name: 'Nee' }));
		await userEvent.click(canvas.getByRole('button', { name: 'Volgende' }));
		await expect(canvas.getByText('Pagina 2 van 2 · anoniem')).toBeVisible();
		await expect(canvas.getByText('Kom je volgend jaar weer?')).toBeVisible();
		await expect(canvas.getByRole('button', { name: 'Versturen' })).toBeVisible();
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
			http.get('*/rest/v1/surveys', () => HttpResponse.json([
				{
					...OPEN_SURVEY,
					id: 13,
					status: 'draft',
					fill_modes: ['anonymous'],
				},
			])),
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
