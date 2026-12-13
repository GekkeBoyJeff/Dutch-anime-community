// Storybook stories for OwnSupportPage: "Jij › Supporter" of a Kaikei supporter whose name is on the Thank you wall
// (Default), of a member who gave less than € 5, who has no tier but may put their name on the wall (SmallDonation), of
// a member who never gave, who sees "Steun DAC" (NoDonation), and the page when loading the card fails (Failed). Mock
// Service Worker answers every request of the card and the switch for the Thank you wall.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { countScans, OWN_MEMBER } from '@/materials/dashboard/me/OwnOverviewPage/OwnOverviewPage.stories';

import OwnSupportPage from './OwnSupportPage';

// What every story with a card answers alike, besides the row and what the member gave: the secret behind the QR
// code, no warns, no ban, the scans, and the switch for the Thank you wall saving.
const CARD_ANSWERS = [
	http.post('*/rest/v1/rpc/my_card_token', () => HttpResponse.json('story-card-token')),
	http.post('*/rest/v1/rpc/my_warns', () => HttpResponse.json([])),
	http.post('*/rest/v1/rpc/my_ban', () => HttpResponse.json([])),
	http.head('*/rest/v1/scans', countScans),
	http.patch('*/rest/v1/members', () => new HttpResponse(null, { status: 204 })),
];

// The member's own row, as the members table gives it with .single(): one object, with their name on the Thank you
// wall or not.
const answerMember = (isOnThankYouWall: boolean) => http.get('*/rest/v1/members', () => HttpResponse.json({
	...OWN_MEMBER,
	show_on_thank_you_wall: isOnThankYouWall,
}));

// What the member gave on Ko-fi, as my_support() gives it with .single(): one object.
const answerSupport = (support: { tier: string | null; since: string | null; total_cents: number; may_be_on_thank_you_wall: boolean }) => (
	http.post('*/rest/v1/rpc/my_support', () => HttpResponse.json(support))
);

const meta: Meta<typeof OwnSupportPage> = {
	title: 'Dashboard/Me/OwnSupportPage',
	component: OwnSupportPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/supporter/',
			},
		},
		msw: [
			...CARD_ANSWERS,
			answerMember(true),
			answerSupport({
				tier: 'kaikei',
				since: '2025-03-02',
				total_cents: 900,
				may_be_on_thank_you_wall: true,
			}),
		],
		docs: {
			description: {
				component: '"Jij › Supporter": your supporter tier, since when you give on Ko-fi and how much in all, or "Steun DAC" without a tier; what each tier gets, side by side from the tablet up and one tier at a time on a phone; the switch for your name on the Thank you wall once you gave; and the button to Ko-fi.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnSupportPage>;

export const Default: Story = {};

export const SmallDonation: Story = {
	parameters: {
		msw: [
			...CARD_ANSWERS,
			answerMember(false),
			answerSupport({
				tier: null,
				since: '2026-10-05',
				total_cents: 300,
				may_be_on_thank_you_wall: true,
			}),
		],
	},
};

export const NoDonation: Story = {
	parameters: {
		msw: [
			...CARD_ANSWERS,
			answerMember(false),
			answerSupport({
				tier: null,
				since: null,
				total_cents: 0,
				may_be_on_thank_you_wall: false,
			}),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
