// Storybook stories for MemberList: the members of "Leden › Iedereen" as the members table answers (Default), no
// member that matches (Empty), and the list when loading fails (Failed). Mock Service Worker answers the list's request.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MemberList from './MemberList';

// Three members as the members table gives them: one in good standing, one with a yellow warn that still counts, and
// one with a standing ban.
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
		bans: [
			{
				lifted_at: null,
			},
		],
	},
];

const meta: Meta<typeof MemberList> = {
	title: 'Dashboard/Members/MemberList',
	component: MemberList,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(MEMBERS)),
		],
		docs: {
			description: {
				component: 'The members of "Leden › Iedereen": the filter and the search choose which, fifty at a time, with "Meer laden" for the next fifty.',
			},
			story: {
				inline: false,
				height: '22rem',
			},
		},
	},
	args: {
		filter: 'all',
		search: '',
	},
};

export default meta;

type Story = StoryObj<typeof MemberList>;

export const Default: Story = {};

export const Empty: Story = {
	args: {
		search: 'zzz',
	},
	parameters: {
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
