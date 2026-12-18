// Storybook stories for BansPage: "Leden › Bans" with two bans that stand and one that was lifted, as the bans table
// answers (Default), without any ban (Empty), and when loading fails (Failed). Mock Service Worker answers the page's
// request.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import BansPage from './BansPage';

// The bans, newest first, each with the banned member and who banned them, as the bans table gives them.
const BANS = [
	{
		id: 4,
		reason: 'Tweede rode warn',
		created_at: '2026-11-28T19:00:00Z',
		lifted_at: null,
		member: {
			id: 5,
			display_name: null,
			discord_name: 'Fifth Member',
			discord_handle: 'fifthmember',
			discord_avatar_url: null,
		},
		banner: {
			display_name: null,
			discord_name: 'Name Surname',
			discord_avatar_url: null,
		},
	},
	{
		id: 3,
		reason: 'Ongepaste plaatjes in #memes',
		created_at: '2026-10-05T21:15:00Z',
		lifted_at: null,
		member: {
			id: 6,
			display_name: 'Sixth',
			discord_name: 'Sixth Member',
			discord_handle: 'sixthmember',
			discord_avatar_url: null,
		},
		banner: {
			display_name: 'Second',
			discord_name: 'Second Member',
			discord_avatar_url: null,
		},
	},
	{
		id: 2,
		reason: 'Spam in meerdere kanalen',
		created_at: '2026-02-14T16:00:00Z',
		lifted_at: '2026-03-01T12:00:00Z',
		member: {
			id: 3,
			display_name: null,
			discord_name: 'Third Member',
			discord_handle: 'thirdmember',
			discord_avatar_url: null,
		},
		banner: {
			display_name: null,
			discord_name: 'Name Surname',
			discord_avatar_url: null,
		},
	},
];

const meta: Meta<typeof BansPage> = {
	title: 'Dashboard/Members/BansPage',
	component: BansPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/leden/bans/',
			},
		},
		msw: [
			http.get('*/rest/v1/bans', () => HttpResponse.json(BANS)),
		],
		docs: {
			description: {
				component: '"Leden › Bans": who is banned now, and under "Opgeheven" the bans that were lifted. A ban is given from a dossier; an unban goes through the unban server in Discord.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof BansPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/bans', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
