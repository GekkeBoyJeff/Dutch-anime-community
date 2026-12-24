// Storybook stories for CostsPage: "Geld › Kosten" with this year's costs, their bars per con, "Meetups" and
// "Algemeen", the year in four numbers and a claim still on its way (Default), a year without any cost (Empty), and the
// page when loading the events fails (Failed). Mock Service Worker answers the events, the year's costs and claims, the
// year's totals and who claimed.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MONEY_EVENTS, THIS_YEAR } from '@/modules/money/moneyStoryData';

import CostsPage from './CostsPage';

// Who the rows name, as money_people() gives them; Third Member is a supporter.
export const MONEY_PEOPLE = [
	{
		member_id: 1,
		name: 'Name Surname',
		avatar_url: null,
		handle: 'namesurname',
		tier: null,
	},
	{
		member_id: 2,
		name: 'Second Member',
		avatar_url: null,
		handle: 'secondmember',
		tier: null,
	},
	{
		member_id: 3,
		name: 'Third Member',
		avatar_url: null,
		handle: 'thirdmember',
		tier: 'kaikei',
	},
];

// The year's costs, newest first, as the costs table gives them with the member of a paid claim: the stand rent from
// the DAC account, a paid claim (the train tickets), prizes paid in cash, and hosting for no event.
export const COSTS = [
	{
		id: 40,
		description: 'Treinkaartjes',
		amount_cents: 4580,
		category: 'travel',
		event_id: 3,
		paid_with: null,
		spent_on: `${THIS_YEAR}-06-13`,
		expense_claim_id: 30,
		receipt_path: null,
		created_at: `${THIS_YEAR}-06-20T10:00:00Z`,
		created_by: 1,
		expense_claims: { member_id: 2 },
	},
	{
		id: 41,
		description: 'Huur standplaats',
		amount_cents: 12000,
		category: 'stand_rent',
		event_id: 3,
		paid_with: 'dac_account',
		spent_on: `${THIS_YEAR}-05-20`,
		expense_claim_id: null,
		receipt_path: null,
		created_at: `${THIS_YEAR}-05-20T10:00:00Z`,
		created_by: 1,
		expense_claims: null,
	},
	{
		id: 39,
		description: 'Prijzen voor de quiz',
		amount_cents: 2350,
		category: 'prizes',
		event_id: 2,
		paid_with: 'cash',
		spent_on: `${THIS_YEAR}-03-10`,
		expense_claim_id: null,
		receipt_path: null,
		created_at: `${THIS_YEAR}-03-10T10:00:00Z`,
		created_by: 1,
		expense_claims: null,
	},
	{
		id: 38,
		description: 'Hosting van de site',
		amount_cents: 1200,
		category: 'hosting',
		event_id: null,
		paid_with: 'dac_account',
		spent_on: `${THIS_YEAR}-01-05`,
		expense_claim_id: null,
		receipt_path: null,
		created_at: `${THIS_YEAR}-01-05T10:00:00Z`,
		created_by: 1,
		expense_claims: null,
	},
];

// A claim of the year that is open: in the list, in no total.
export const PENDING_CLAIMS = [
	{
		id: 36,
		member_id: 3,
		event_id: 3,
		description: 'Banner voor de stand',
		amount_cents: 1899,
		receipt_date: `${THIS_YEAR}-06-01`,
		receipt_path: '3/bon-banner.pdf',
		iban: 'NL00BANK0123456789',
		account_holder: 'T. Member',
		status: 'open',
		submitted_at: `${THIS_YEAR}-06-01T18:00:00Z`,
		decided_at: null,
		decided_by: null,
		paid_at: null,
		paid_by: null,
		rejection_reason: null,
		rejection_message: null,
	},
];

// What year_overview() gives for the year with .single(): one object. Saldo op 1 januari + ontvangen − betaald = saldo
// nu.
export const YEAR_TOTALS = {
	paid_cents: 20130,
	received_cents: 31500,
	start_balance_cents: 50000,
	end_balance_cents: 61370,
	claims_to_pay_cents: 1899,
};

const meta: Meta<typeof CostsPage> = {
	title: 'Dashboard/Money/CostsPage',
	component: CostsPage,
	// The rows are shared data, not stories: the other stories of Geld answer with them too.
	excludeStories: ['MONEY_PEOPLE', 'COSTS', 'PENDING_CLAIMS', 'YEAR_TOTALS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/',
			},
		},
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			http.get('*/rest/v1/costs', () => HttpResponse.json(COSTS)),
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(PENDING_CLAIMS)),
			http.post('*/rest/v1/rpc/year_overview', () => HttpResponse.json(YEAR_TOTALS)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
		],
		docs: {
			description: {
				component: '"Geld › Kosten": where the money went this year, as bars per con, "Meetups" and "Algemeen", the year in four numbers beside it, then every cost in a list. A claim that is open or approved shows in the list but counts in no total until it is paid. Only "Geld" opens it.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CostsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			http.get('*/rest/v1/costs', () => HttpResponse.json([])),
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/year_overview', () => HttpResponse.json({
				paid_cents: 0,
				received_cents: 0,
				start_balance_cents: 50000,
				end_balance_cents: 50000,
				claims_to_pay_cents: 0,
			})),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
