// Storybook stories for OwnOverviewPage: "Jij › Overzicht" of a member in good standing, with their card and their
// events (Default), of a member with a yellow warn and a red one that two yellows became (Warned), of a banned member
// (Banned), and the page when loading the card fails (Failed). Mock Service Worker answers the card, its warns and ban,
// the badges and the next con, and the events of "Je evenementen".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { BADGES, NEXT_CON } from '@/materials/dashboard/me/BadgeStamps/BadgeStamps.stories';
import { EVENTS, SIGNUPS } from '@/materials/dashboard/me/OwnEvents/OwnEvents.stories';

import OwnOverviewPage from './OwnOverviewPage';

// The member's own row, as the members table gives it with .single(): one object, not a list. Start loads the same
// card.
export const OWN_MEMBER = {
	discord_name: 'Name Surname',
	discord_handle: 'namesurname',
	display_name: null,
	favourite_anime: 'Frieren',
	card_photo_url: null,
	show_on_thank_you_wall: false,
	rank: 'oyabun',
	created_at: '2023-01-20T12:00:00Z',
};

// The card is scanned at the stand on three con days. A count is a HEAD request: the database says how many in the
// header content-range, which a browser shows a script only when access-control-expose-headers names it. The supporter
// page counts the same scans.
export const countScans = () => new HttpResponse(null, {
	headers: {
		'content-range': '*/3',
		'access-control-expose-headers': 'content-range',
	},
});

// What every story with a card answers alike: the row, the secret behind the QR code, what the member gave (Kaikei, as
// my_support() gives it with .single(): one object), the scans, the badges with the next con, and the events of "Je
// evenementen".
const CARD_ANSWERS = [
	http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
	http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
	http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json({
		tier: 'kaikei',
		since: '2025-03-02',
		total_cents: 900,
		may_be_on_thank_you_wall: true,
	})),
	http.head('*/rest/v1/scans', countScans),
	http.post('*/rest/v1/rpc/my_badges', () => HttpResponse.json(BADGES)),
	http.post('*/rest/v1/rpc/my_next_con', () => HttpResponse.json(NEXT_CON)),
	http.get('*/rest/v1/events', () => HttpResponse.json(EVENTS)),
	http.get('*/rest/v1/signups', () => HttpResponse.json(SIGNUPS)),
];

// A red warn that two yellows became, and a yellow one after it, as my_warns() gives them; the two yellows it replaced
// point at it (merged_into) and no longer count.
const WARNS = [
	{
		id: 9,
		colour: 'red',
		reason: 'Spoilers zonder spoilertag',
		created_at: '2026-11-10T21:45:00Z',
		counts_until: '2099-01-01T00:00:00Z',
		is_combined: true,
		merged_into: null,
	},
	{
		id: 8,
		colour: 'yellow',
		reason: 'Spoilers zonder spoilertag',
		created_at: '2026-11-10T21:40:00Z',
		counts_until: '2099-01-01T00:00:00Z',
		is_combined: false,
		merged_into: 9,
	},
	{
		id: 6,
		colour: 'yellow',
		reason: 'Spammen in #memes',
		created_at: '2026-06-02T18:00:00Z',
		counts_until: '2099-01-01T00:00:00Z',
		is_combined: false,
		merged_into: 9,
	},
	{
		id: 11,
		colour: 'yellow',
		reason: 'Schelden in #algemeen',
		created_at: '2026-11-28T20:10:00Z',
		counts_until: '2099-01-01T00:00:00Z',
		is_combined: false,
		merged_into: null,
	},
];

// The standing ban, as my_ban() gives it: a list with one row.
const BAN = {
	created_at: '2026-11-29T12:00:00Z',
	reason: 'Tweede rode warn',
};

const meta: Meta<typeof OwnOverviewPage> = {
	title: 'Dashboard/Me/OwnOverviewPage',
	component: OwnOverviewPage,
	// OWN_MEMBER and countScans are shared data, not stories.
	excludeStories: ['OWN_MEMBER', 'countScans'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/',
			},
		},
		msw: [
			...CARD_ANSWERS,
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
		],
		docs: {
			description: {
				component: '"Jij › Overzicht": your own member card, which you can tilt and turn to the QR code that is scanned at the DAC stand, and your status: in order, or your warns and ban with why. Below it your badges and the coming events you signed up for or wait for.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnOverviewPage>;

export const Default: Story = {};

export const Warned: Story = {
	parameters: {
		msw: [
			...CARD_ANSWERS,
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json(WARNS)),
			http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
		],
	},
};

export const Banned: Story = {
	parameters: {
		msw: [
			...CARD_ANSWERS,
			http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json(WARNS)),
			http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([BAN])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
