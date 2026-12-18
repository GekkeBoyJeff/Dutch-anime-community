// Storybook stories for CostsOfYear: this year on "Geld › Kosten" with its total, its bars, "Dit jaar" and every cost
// (Default), and the year when loading it fails, with the year switch still on screen (Failed). Mock Service Worker
// answers the year's costs, its open claims, its totals and who claimed.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import {
	COSTS,
	MONEY_EVENTS,
	MONEY_PEOPLE,
	PENDING_CLAIMS,
	YEAR_TOTALS,
} from '@/modules/money/pages/CostsPage/CostsPage.stories';

import CostsOfYear from './CostsOfYear';

// The events as the page hands them on, by id: MONEY_EVENTS shaped as moneyEventsQuery shapes them.
export const MONEY_EVENT_MAP = new Map<number, MoneyEvent>(MONEY_EVENTS.map((event) => [event.id, {
	id: event.id,
	name: event.name,
	kind: event.kind,
	startsAt: new Date(event.starts_at),
	endsAt: event.ends_at ? new Date(event.ends_at) : undefined,
}]));

const meta: Meta<typeof CostsOfYear> = {
	title: 'Dashboard/Money/CostsOfYear',
	component: CostsOfYear,
	// MONEY_EVENT_MAP is shared data, not a story: YearOverview and IncomeDialog take it too.
	excludeStories: ['MONEY_EVENT_MAP'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/costs', () => HttpResponse.json(COSTS)),
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(PENDING_CLAIMS)),
			http.post('*/rest/v1/rpc/year_overview', () => HttpResponse.json(YEAR_TOTALS)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
		],
		docs: {
			description: {
				component: 'One year on "Geld › Kosten": the year switch with the year\'s total and its bars per con, "Meetups" and "Algemeen", the year in four numbers beside it, then every cost in a list. It loads the year itself, so a year that fails to load keeps the switch on screen, with a retry under it.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		events: MONEY_EVENT_MAP,
		onSelectCost: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof CostsOfYear>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
