// Storybook stories for EventCosts: the "Kosten" tab of the con, with the stand rent, a paid claim for train tickets,
// two claims still on their way and what the con before it cost (Default), a con without any cost or claim and without
// a con before it (Empty), and the tab when loading fails (Failed). Mock Service Worker answers the costs, the claims
// (event_claims), the events a cost can be booked on and the con before this one. Never save or remove in the cost's
// panel: it saves.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { CON_EVENT } from '@/modules/events/eventsStoryData';
import { MONEY_EVENTS } from '@/modules/money/moneyStoryData';
import { CLAIMS } from '@/modules/money/pages/ClaimsPage/ClaimsPage.stories';
import { COSTS, MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';
import type { Tables } from '@/types/database.types';

import EventCosts from './EventCosts';

const THIS_YEAR = new Date().getFullYear();

// The con before this one, as the events table gives it: in February of this year, so "Geweest" lists it too.
export const PREVIOUS_CON: Tables<'events'> = {
	id: 6,
	name: 'Winter-con',
	slug: 'winter-con',
	kind: 'con',
	status: 'published',
	starts_at: `${THIS_YEAR}-02-14T10:00:00+01:00`,
	ends_at: `${THIS_YEAR}-02-15T17:00:00+01:00`,
	is_weekly: false,
	place: 'Utrecht',
	photo_path: null,
	short_description: 'De DAC-stand op de Winter-con.',
	description: null,
	signup_limit: null,
	has_waitlist: false,
	contribution: null,
	contribution_cents: null,
	age_note: null,
	bring_along: null,
	created_at: `${THIS_YEAR - 1}-11-01T12:00:00Z`,
	created_by: 2,
};

// What the con before cost: its stand rent, as the costs table gives it. Geld's costs are this year's costs of the con
// itself.
const PREVIOUS_CON_COST: Tables<'costs'> = {
	id: 37,
	description: 'Huur standplaats',
	amount_cents: 12000,
	category: 'stand_rent',
	event_id: PREVIOUS_CON.id,
	paid_with: 'dac_account',
	spent_on: `${THIS_YEAR}-01-10`,
	expense_claim_id: null,
	receipt_path: null,
	created_at: `${THIS_YEAR}-01-10T10:00:00Z`,
	created_by: 1,
};

const EVENT_COSTS = [...COSTS, PREVIOUS_CON_COST];

// The con's claims as event_claims() gives them to the event team: Geld's claims for the con, without the account
// number, with the name of who claimed.
const CON_CLAIMS = CLAIMS
	.filter((claim) => claim.event_id === CON_EVENT.event.id)
	.map((claim) => ({
		claim_id: claim.id,
		member_id: claim.member_id,
		name: MONEY_PEOPLE.find((person) => person.member_id === claim.member_id)?.name,
		description: claim.description,
		amount_cents: claim.amount_cents,
		receipt_date: claim.receipt_date,
		status: claim.status,
	}));

// What the tab asks: the costs of one event (event_id=eq.…), the claims of the con, and the events, either all of them
// (with Geld's columns, for the cost's panel) or the con before this one (kind=eq.con, starts_at=lt.…, with only its
// id and name). The con before asks the same claims; only its costs count, so one answer serves both.
export const COST_ANSWERS = [
	http.get('*/rest/v1/costs', ({ request }) => {
		const eventId = new URL(request.url).searchParams.get('event_id');

		return HttpResponse.json(EVENT_COSTS.filter((cost) => `eq.${cost.event_id}` === eventId));
	}),
	http.post('*/rest/v1/rpc/event_claims', () => HttpResponse.json(CON_CLAIMS)),
	http.get('*/rest/v1/events', ({ request }) => {
		const isPreviousAsked = new URL(request.url).searchParams.has('starts_at');
		const previous = {
			id: PREVIOUS_CON.id,
			name: PREVIOUS_CON.name,
		};

		return HttpResponse.json(isPreviousAsked ? [previous] : MONEY_EVENTS);
	}),
];

const meta: Meta<typeof EventCosts> = {
	title: 'Dashboard/Events/EventCosts',
	component: EventCosts,
	// PREVIOUS_CON and COST_ANSWERS are shared data, not stories: AfterCon and EventPage ask the same.
	excludeStories: ['PREVIOUS_CON', 'COST_ANSWERS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: COST_ANSWERS,
		docs: {
			description: {
				component: 'The "Kosten" tab of an event: what it cost, the claims still open and what the event before it cost, then every cost and claim, newest first. Everyone on the event team sees it and adds costs here; changing a cost and handling a claim stay with "Geld". It loads itself, beside the event.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		loadedEvent: CON_EVENT,
		canEditMoney: true,
	},
};

export default meta;

type Story = StoryObj<typeof EventCosts>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/costs', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/event_claims', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', ({ request }) => {
				const isPreviousAsked = new URL(request.url).searchParams.has('starts_at');

				return HttpResponse.json(isPreviousAsked ? [] : MONEY_EVENTS);
			}),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
