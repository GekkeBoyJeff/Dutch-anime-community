// Storybook stories for YearOverview: this year with its costs per con, "Meetups" and "Algemeen", its incomes per kind,
// the result and the balances (Default), and the year when loading it fails (Failed). Mock Service Worker answers the
// year's costs and incomes, its totals and whether it has a balance on 1 January.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { MONEY_EVENT_MAP } from '@/materials/dashboard/money/CostsOfYear/CostsOfYear.stories';
import { COSTS, YEAR_TOTALS } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';
import { INCOMES } from '@/materials/dashboard/money/IncomesPage/IncomesPage.stories';

import YearOverview from './YearOverview';

const THIS_YEAR = new Date().getFullYear();

// The answers for one year, as the overview asks them: only the event and amount of each cost, only the kind and amount
// of each income, the totals of year_overview() as one object (.single()), and the year's row in money_years as a list
// (.maybeSingle()), which says it has a balance on 1 January.
export const YEAR_ANSWERS = [
	http.get('*/rest/v1/costs', () => HttpResponse.json(COSTS.map((cost) => ({
		event_id: cost.event_id,
		amount_cents: cost.amount_cents,
	})))),
	http.get('*/rest/v1/incomes', () => HttpResponse.json(INCOMES.map((income) => ({
		kind: income.kind,
		amount_cents: income.amount_cents,
	})))),
	http.post('*/rest/v1/rpc/year_overview', () => HttpResponse.json(YEAR_TOTALS)),
	http.get('*/rest/v1/money_years', () => HttpResponse.json([{ year: THIS_YEAR }])),
];

const meta: Meta<typeof YearOverview> = {
	title: 'Dashboard/Money/YearOverview',
	component: YearOverview,
	// YEAR_ANSWERS is shared data, not a story: YearOverviewPage answers with it too.
	excludeStories: ['YEAR_ANSWERS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: YEAR_ANSWERS,
		docs: {
			description: {
				component: 'One year on "Geld › Jaaroverzicht", under the year switch: costs per con, "Meetups" and "Algemeen", incomes per kind, the result and the balances, with "Saldo op 1 januari aanpassen". The same goes on paper when the page prints. It loads the year itself, so a year that fails leaves the switch on screen.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		year: THIS_YEAR,
		events: MONEY_EVENT_MAP,
		isPrinting: false,
		onPrinted: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof YearOverview>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
