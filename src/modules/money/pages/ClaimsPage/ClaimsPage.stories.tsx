// Storybook stories for ClaimsPage: "Geld › Declaraties" with two open claims, the first in the side panel with its
// receipt, two approved and one paid (Default), without any claim (Empty), and the page when loading fails (Failed).
// Mock Service Worker answers the claims, who claimed and decided, and the link to a receipt.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { APPROVED_CLAIM, OPEN_CLAIM, OWN_OPEN_CLAIM } from '@/modules/money/moneyStoryData';
import { MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';

import ClaimsPage from './ClaimsPage';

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
	// The claims and the receipt's link are shared data, not stories: the other stories of claims use them too.
	excludeStories: [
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
