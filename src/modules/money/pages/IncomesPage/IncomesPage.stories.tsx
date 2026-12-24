// Storybook stories for IncomesPage: "Geld › Inkomsten" with two Ko-fi donations, one of them linked to a member, sales
// at the stand and a sponsor (Default), without any income (Empty), and the page when loading fails (Failed). Mock
// Service Worker answers the incomes, the linked Ko-fi names, the events and the linked members.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { IncomeRow } from '@/modules/money/data/incomes';
import { MONEY_EVENTS } from '@/modules/money/moneyStoryData';
import { MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';

import IncomesPage from './IncomesPage';

// The tiles count the current calendar year, so every income is dated in it.
const THIS_YEAR = new Date().getFullYear();

// A Ko-fi donation whose name is not linked to a member yet; the dialog that links it shows the same donation.
export const KOFI_DONATION: IncomeRow = {
	id: 12,
	kind: 'kofi',
	source: 'animefan99',
	description: null,
	amount_cents: 500,
	received_on: `${THIS_YEAR}-06-02`,
	event_id: null,
	kofi_transaction_id: 'story-kofi-2',
	created_at: `${THIS_YEAR}-06-02T08:00:00Z`,
	created_by: null,
};

// Every income, newest first, as the incomes table gives them (every column); they add up to what year_overview() gives
// the other stories of Geld as received.
export const INCOMES = [
	{
		id: 10,
		kind: 'sale',
		source: 'De stand',
		description: 'Stickers en buttons',
		amount_cents: 18000,
		received_on: `${THIS_YEAR}-06-14`,
		event_id: 3,
		kofi_transaction_id: null,
		created_at: `${THIS_YEAR}-06-14T20:00:00Z`,
		created_by: 1,
	},
	KOFI_DONATION,
	{
		id: 11,
		kind: 'kofi',
		source: 'sakura_k',
		description: null,
		amount_cents: 1000,
		received_on: `${THIS_YEAR}-05-18`,
		event_id: null,
		kofi_transaction_id: 'story-kofi-1',
		created_at: `${THIS_YEAR}-05-18T08:00:00Z`,
		created_by: null,
	},
	{
		id: 9,
		kind: 'sponsor',
		source: 'Example Shop',
		description: 'Advertentie in de DAC Krant',
		amount_cents: 12000,
		received_on: `${THIS_YEAR}-02-01`,
		event_id: null,
		kofi_transaction_id: null,
		created_at: `${THIS_YEAR}-02-01T12:00:00Z`,
		created_by: 1,
	},
];

// The Ko-fi names linked to a member: sakura_k is Third Member, animefan99 is not linked yet.
const KOFI_NAMES = [
	{
		name: 'sakura_k',
		member_id: 3,
	},
];

const meta: Meta<typeof IncomesPage> = {
	title: 'Dashboard/Money/IncomesPage',
	component: IncomesPage,
	// KOFI_DONATION and INCOMES are shared data, not stories: the Ko-fi dialog and the year overview use them too.
	excludeStories: ['KOFI_DONATION', 'INCOMES'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/inkomsten/',
			},
		},
		msw: [
			http.get('*/rest/v1/incomes', () => HttpResponse.json(INCOMES)),
			http.get('*/rest/v1/kofi_names', () => HttpResponse.json(KOFI_NAMES)),
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
		],
		docs: {
			description: {
				component: '"Geld › Inkomsten": what came in this year, Ko-fi apart from the rest, then every income in a list. Ko-fi donations come in by themselves with the donor\'s Ko-fi name; linking that name to a member gives them the supporter rim on their card. The rest the treasurer adds.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof IncomesPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/incomes', () => HttpResponse.json([])),
			http.get('*/rest/v1/kofi_names', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
