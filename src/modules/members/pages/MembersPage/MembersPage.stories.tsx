// Storybook stories for MembersPage: "Leden › Iedereen" with three members and the counts beside the filters, as the
// members table answers (Default), without any member (Empty), and when loading fails (Failed). Mock Service Worker
// answers the list and the counts, per filter.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MembersPage from './MembersPage';

// Three members as the members table gives them: a yakuza, a member with a yellow warn that still counts, and one with
// a standing ban.
const MEMBERS = [
	{
		id: 1,
		discord_name: 'Name Surname',
		display_name: null,
		discord_handle: 'namesurname',
		discord_avatar_url: null,
		rank: 'yakuza',
		joined_at: '2024-03-02T18:00:00Z',
		created_at: '2024-03-02T18:00:00Z',
		last_seen_at: '2026-12-09T20:15:00Z',
		warns: [],
		bans: [],
	},
	{
		id: 2,
		discord_name: 'Second Member',
		display_name: 'Second',
		discord_handle: 'secondmember',
		discord_avatar_url: null,
		rank: 'member',
		joined_at: '2025-06-11T12:00:00Z',
		created_at: '2025-06-11T12:00:00Z',
		last_seen_at: '2026-11-28T09:00:00Z',
		warns: [
			{
				colour: 'yellow',
				counts_until: '2099-01-01T00:00:00Z',
				merged_into: null,
				revoked_at: null,
			},
		],
		bans: [],
	},
	{
		id: 3,
		discord_name: 'Third Member',
		display_name: null,
		discord_handle: 'thirdmember',
		discord_avatar_url: null,
		rank: 'member',
		joined_at: '2023-01-20T12:00:00Z',
		created_at: '2023-01-20T12:00:00Z',
		last_seen_at: null,
		warns: [],
		bans: [{ lifted_at: null }],
	},
];

// The members one filter asks for: "Staff" asks for every rank but member (rank=neq.member), "Met warn" for the
// members with a warn that counts (warns.revoked_at=is.null); "Alles" for everyone.
const findMembers = (url: string) => {
	const params = new URL(url).searchParams;

	if (params.has('rank')) {
		return MEMBERS.filter((member) => member.rank !== 'member');
	}

	if (params.has('warns.revoked_at')) {
		return MEMBERS.filter((member) => member.warns.length > 0);
	}

	return MEMBERS;
};

// The counts beside the filters are HEAD requests: the database says how many in the header content-range ("*/3"),
// without rows. A browser shows a script a header of an answer from another address only when the answer names it in
// access-control-expose-headers, as Supabase does.
const countMembers = (count: number) => new HttpResponse(null, {
	headers: {
		'content-range': `*/${count}`,
		'access-control-expose-headers': 'content-range',
	},
});

const meta: Meta<typeof MembersPage> = {
	title: 'Dashboard/Members/MembersPage',
	component: MembersPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/leden/',
			},
		},
		msw: [
			http.head('*/rest/v1/members', ({ request }) => countMembers(findMembers(request.url).length)),
			http.get('*/rest/v1/members', ({ request }) => HttpResponse.json(findMembers(request.url))),
		],
		docs: {
			description: {
				component: '"Leden › Iedereen": every member the dashboard knows from Discord, with their rank and where they stand. The filters "Alles", "Staff" and "Met warn" show their counts; the database filters and searches, fifty members at a time.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MembersPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.head('*/rest/v1/members', () => countMembers(0)),
			http.get('*/rest/v1/members', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
