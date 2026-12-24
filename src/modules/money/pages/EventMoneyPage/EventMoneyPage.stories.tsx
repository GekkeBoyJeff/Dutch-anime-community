// Storybook stories for EventMoneyPage: the costs of the con, with the stand rent, a paid claim and a claim still on its
// way (Default), the meetup without any cost (Empty), an event that does not exist (Missing), and the page when loading
// fails (Failed). Mock Service Worker answers the events, the event's costs and claims, and who claimed.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MONEY_EVENTS } from '@/modules/money/moneyStoryData';
import { COSTS, MONEY_PEOPLE, PENDING_CLAIMS } from '@/modules/money/pages/CostsPage/CostsPage.stories';

import EventMoneyPage from './EventMoneyPage';

// The costs booked on the con (event 3), as the costs table gives them for one event.
const CON_COSTS = COSTS.filter((cost) => cost.event_id === 3);

const meta: Meta<typeof EventMoneyPage> = {
	title: 'Dashboard/Money/EventMoneyPage',
	component: EventMoneyPage,
	parameters: {
		// Known: a heading level is skipped (heading-order).
		a11y: { test: 'todo' },
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/evenement/',
				query: { id: '3' },
			},
		},
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			http.get('*/rest/v1/costs', () => HttpResponse.json(CON_COSTS)),
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(PENDING_CLAIMS)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
		],
		docs: {
			description: {
				component: 'One event in "Geld › Kosten", opened from its bar: every cost booked on it, with the total. A claim for the event shows from the moment it is submitted, but counts in "Samen" only once it is paid.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventMoneyPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '2' },
			},
		},
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			http.get('*/rest/v1/costs', () => HttpResponse.json([])),
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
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
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			http.get('*/rest/v1/costs', () => HttpResponse.json([])),
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
