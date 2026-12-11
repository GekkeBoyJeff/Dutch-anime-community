// Storybook stories for OwnClaimsPage: "Jij › Declaraties" with an open, an approved, a rejected and a paid claim and
// the two totals (Default), without any claim (Empty), and the page when loading fails (Failed). Mock Service Worker
// answers the claims and the events they were for.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import OwnClaimsPage from './OwnClaimsPage';

// "Uitbetaald" counts what was paid out in the current calendar year, so the paid claim is dated in it.
const THIS_YEAR = new Date().getFullYear();

// The member's claims, newest first, as the expense_claims table gives them (every column).
const CLAIMS = [
	{
		id: 34,
		member_id: 1,
		event_id: 2,
		description: 'Treinkaartje Zaandam – Utrecht',
		amount_cents: 2450,
		receipt_date: '2026-12-05',
		receipt_path: '1/bon-2026-12-05.jpg',
		iban: 'NL00BANK0123456789',
		account_holder: 'N. Surname',
		status: 'open',
		submitted_at: '2026-12-05T18:00:00Z',
		decided_at: null,
		decided_by: null,
		paid_at: null,
		paid_by: null,
		rejection_reason: null,
		rejection_message: null,
	},
	{
		id: 33,
		member_id: 1,
		event_id: 1,
		description: 'Prijzen voor de quiz',
		amount_cents: 1899,
		receipt_date: '2026-11-28',
		receipt_path: '1/bon-2026-11-28.jpg',
		iban: null,
		account_holder: null,
		status: 'approved',
		submitted_at: '2026-11-28T21:00:00Z',
		decided_at: '2026-11-29T10:00:00Z',
		decided_by: 2,
		paid_at: null,
		paid_by: null,
		rejection_reason: null,
		rejection_message: null,
	},
	{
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
	},
	{
		id: 30,
		member_id: 1,
		event_id: 2,
		description: 'Huur van het busje',
		amount_cents: 6500,
		receipt_date: `${THIS_YEAR}-01-02`,
		receipt_path: `1/bon-${THIS_YEAR}-01-02.jpg`,
		iban: 'NL00BANK0123456789',
		account_holder: 'N. Surname',
		status: 'paid',
		submitted_at: `${THIS_YEAR}-01-02T09:00:00Z`,
		decided_at: `${THIS_YEAR}-01-02T10:00:00Z`,
		decided_by: 2,
		paid_at: `${THIS_YEAR}-01-02T11:00:00Z`,
		paid_by: 2,
		rejection_reason: null,
		rejection_message: null,
	},
];

// The events a claim can be for, newest first, with the columns Geld reads of them; the story of a new claim answers
// with them too.
export const MONEY_EVENTS = [
	{
		id: 2,
		name: 'Meetup Utrecht',
		kind: 'meetup',
		starts_at: '2026-12-06T13:00:00+01:00',
		ends_at: '2026-12-06T18:00:00+01:00',
		photo_path: null,
	},
	{
		id: 1,
		name: 'Animecon 2026',
		kind: 'con',
		starts_at: '2026-11-28T10:00:00+01:00',
		ends_at: '2026-11-29T18:00:00+01:00',
		photo_path: null,
	},
];

const meta: Meta<typeof OwnClaimsPage> = {
	title: 'Dashboard/Me/OwnClaimsPage',
	component: OwnClaimsPage,
	// MONEY_EVENTS is shared data, not a story.
	excludeStories: ['MONEY_EVENTS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/declaraties/',
			},
		},
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json(CLAIMS)),
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
		],
		docs: {
			description: {
				component: '"Jij › Declaraties": the money you paid for DAC and get back, what you still get and what was paid out this year, and each claim with the event it was for and where it stands. Everyone from stand-staff up has this page.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnClaimsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/expense_claims', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json(MONEY_EVENTS)),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
