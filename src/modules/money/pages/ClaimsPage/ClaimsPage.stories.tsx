// Storybook stories for ClaimsPage: "Geld › Declaraties" with two open claims, the first in the side panel with its
// receipt, two approved and one paid (Default), without any claim (Empty), and the page when loading fails (Failed).
// Mock Service Worker answers the claims, who claimed and decided, and the link to a receipt.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import type { ClaimRow } from '@/modules/money/data/claims';
import { MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';

import ClaimsPage from './ClaimsPage';

// The open claim of Third Member as the expense_claims table gives it; the side panel, the reject dialog and the pdf
// show the same claim.
export const OPEN_CLAIM: ClaimRow = {
	id: 34,
	member_id: 3,
	event_id: 3,
	description: 'Printwerk flyers',
	amount_cents: 1899,
	receipt_date: '2026-12-01',
	receipt_path: '3/bon-flyers.pdf',
	iban: 'NL00BANK0123456789',
	account_holder: 'T. Member',
	status: 'open',
	submitted_at: '2026-12-01T18:00:00Z',
	decided_at: null,
	decided_by: null,
	paid_at: null,
	paid_by: null,
	rejection_reason: null,
	rejection_message: null,
};

// The story member's own claim, open, for no event: Geld cannot decide on it, and "Van jou" on Start lists it.
export const OWN_OPEN_CLAIM: ClaimRow = {
	id: 35,
	member_id: 1,
	event_id: null,
	description: 'Taxi naar de stand',
	amount_cents: 2600,
	receipt_date: '2026-11-30',
	receipt_path: '1/bon-taxi.pdf',
	iban: null,
	account_holder: null,
	status: 'open',
	submitted_at: '2026-11-30T21:00:00Z',
	decided_at: null,
	decided_by: null,
	paid_at: null,
	paid_by: null,
	rejection_reason: null,
	rejection_message: null,
};

// An approved claim of Second Member for the meetup, waiting to be paid; Start lists it among the claims to pay.
export const APPROVED_CLAIM: ClaimRow = {
	id: 33,
	member_id: 2,
	event_id: 2,
	description: 'Prijzen voor de quiz',
	amount_cents: 2350,
	receipt_date: '2026-11-20',
	receipt_path: '2/bon-prijzen.pdf',
	iban: 'NL00BANK0987654321',
	account_holder: 'S. Member',
	status: 'approved',
	submitted_at: '2026-11-20T12:00:00Z',
	decided_at: '2026-11-21T09:00:00Z',
	decided_by: 1,
	paid_at: null,
	paid_by: null,
	rejection_reason: null,
	rejection_message: null,
};

// The claims Geld works with, newest first, as the expense_claims table gives them with the name of their event. The
// second open claim is the story member's own (member 1), which Geld cannot decide on. The receipts are pdfs, so the
// panel shows the file's name instead of asking storage for a picture.
export const CLAIMS = [
	{
		...OPEN_CLAIM,
		events: { name: 'Animecon' },
	},
	{
		...OWN_OPEN_CLAIM,
		events: null,
	},
	{
		...APPROVED_CLAIM,
		events: { name: 'Meetup Utrecht' },
	},
	{
		id: 32,
		member_id: 3,
		event_id: 3,
		description: 'Lijm en karton',
		amount_cents: 1450,
		receipt_date: '2026-11-18',
		receipt_path: '3/bon-karton.pdf',
		iban: null,
		account_holder: null,
		status: 'approved',
		submitted_at: '2026-11-18T12:00:00Z',
		decided_at: '2026-11-19T09:00:00Z',
		decided_by: 1,
		paid_at: null,
		paid_by: null,
		rejection_reason: null,
		rejection_message: null,
		events: { name: 'Animecon' },
	},
	{
		id: 30,
		member_id: 2,
		event_id: 3,
		description: 'Treinkaartjes',
		amount_cents: 4580,
		receipt_date: '2026-11-02',
		receipt_path: '2/bon-trein.pdf',
		iban: 'NL00BANK0987654321',
		account_holder: 'S. Member',
		status: 'paid',
		submitted_at: '2026-11-02T09:00:00Z',
		decided_at: '2026-11-02T10:00:00Z',
		decided_by: 1,
		paid_at: '2026-11-04T11:00:00Z',
		paid_by: 1,
		rejection_reason: null,
		rejection_message: null,
		events: { name: 'Animecon' },
	},
];

// The link to a receipt in the private bucket: storage answers with the path of a signed link, and the client puts the
// storage address in front.
export const RECEIPT_LINK = { signedURL: '/object/sign/receipts/3/bon-flyers.pdf?token=story' };

const meta: Meta<typeof ClaimsPage> = {
	title: 'Dashboard/Money/ClaimsPage',
	component: ClaimsPage,
	// The claims and the receipt's link are shared data, not stories: the other stories of claims and of Start use them too.
	excludeStories: [
		'OPEN_CLAIM',
		'OWN_OPEN_CLAIM',
		'APPROVED_CLAIM',
		'CLAIMS',
		'RECEIPT_LINK',
	],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/geld/declaraties/',
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(CLAIMS)),
			http.post('*/rest/v1/rpc/money_people', () => HttpResponse.json(MONEY_PEOPLE)),
			http.post('*/storage/v1/object/sign/receipts/*', () => HttpResponse.json(RECEIPT_LINK)),
		],
		docs: {
			description: {
				component: '"Geld › Declaraties": claims from receipt to paid. Open claims are checked in the side panel and approved or rejected; approved ones are ticked, exported as a pdf with their receipts and marked paid after paying in the bank app or in cash; paid ones stay listed. Nobody decides on their own claim.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ClaimsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
