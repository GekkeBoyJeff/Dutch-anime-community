// Storybook stories for OwnClaimPage: one of your claims that was approved and paid, from "Ingediend" to "Betaald"
// (Default), one that was rejected, with why and "Nieuwe foto en opnieuw indienen" (Rejected), a claim that is not
// yours or does not exist (Missing), and the page when loading fails (Failed). Mock Service Worker answers the claim,
// the treasurer's name and who decided and paid.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import OwnClaimPage from './OwnClaimPage';

// A paid claim with the event it was for, as the expense_claims table gives it with .maybeSingle(): a list with one
// row.
const PAID_CLAIM = {
	id: 30,
	member_id: 1,
	event_id: 2,
	description: 'Huur van het busje',
	amount_cents: 6500,
	receipt_date: '2026-11-21',
	receipt_path: '1/bon-2026-11-21.jpg',
	iban: 'NL00BANK0123456789',
	account_holder: 'N. Surname',
	status: 'paid',
	submitted_at: '2026-11-21T09:00:00Z',
	decided_at: '2026-11-22T10:00:00Z',
	decided_by: 2,
	paid_at: '2026-11-24T11:00:00Z',
	paid_by: 2,
	rejection_reason: null,
	rejection_message: null,
	events: { name: 'Meetup Utrecht' },
};

// A rejected claim for no event ("Algemeen"), with the treasurer's message.
const REJECTED_CLAIM = {
	id: 31,
	member_id: 1,
	event_id: null,
	description: 'Printpapier',
	amount_cents: 799,
	receipt_date: '2026-11-02',
	receipt_path: '1/bon-2026-11-02.jpg',
	iban: null,
	account_holder: null,
	status: 'rejected',
	submitted_at: '2026-11-02T12:00:00Z',
	decided_at: '2026-11-03T09:00:00Z',
	decided_by: 2,
	paid_at: null,
	paid_by: null,
	rejection_reason: 'De bon is niet leesbaar',
	rejection_message: 'Het totaalbedrag valt weg in de vouw. Maak je een nieuwe foto?',
	events: null,
};

// Who decided on the claim and paid it, as money_people() gives them.
const PEOPLE = [
	{
		member_id: 2,
		name: 'Second',
		avatar_url: null,
		handle: 'secondmember',
		tier: null,
	},
];

const meta: Meta<typeof OwnClaimPage> = {
	title: 'Dashboard/Me/OwnClaimPage',
	component: OwnClaimPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/declaraties/declaratie/',
				query: { id: '30' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([PAID_CLAIM])),
			http.post('*/rest/v1/rpc/treasurer_name', () => HttpResponse.json('Second')),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(PEOPLE)),
		],
		docs: {
			description: {
				component: 'One of your claims on "Jij › Declaraties": what you claimed and where it stands, from "Ingediend" through the treasurer\'s decision to "Betaald". A rejected claim shows why, with one button to send it again with a new photo. You only see your own claims.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnClaimPage>;

export const Default: Story = {};

export const Rejected: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '31' },
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([REJECTED_CLAIM])),
			http.post('*/rest/v1/rpc/treasurer_name', () => HttpResponse.json('Second')),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(PEOPLE)),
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
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/treasurer_name', () => HttpResponse.json('Second')),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
