// Storybook stories for TicketPage: one closed ticket with the start of its conversation and the three people in it
// (Default), its whole conversation at &deel=transcript (Transcript), a ticket that does not exist (Missing), and the
// page when loading fails (Failed). Mock Service Worker answers the ticket and the members who were in it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import TicketPage from './TicketPage';

// The ticket as the tickets table gives it, with its conversation and the people in it: Fourth Member opened it and
// has left the server since.
const TICKET = {
	id: 412,
	number: 'ticket-0412',
	subject: 'Spoilers in #anime-talk',
	opened_at: '2026-11-10T20:55:00Z',
	closed_at: '2026-11-10T21:40:00Z',
	opened_by_name: 'Fourth Member',
	closed_by_name: 'Name Surname',
	closed_by_discord_id: '100000000000000001',
	log_message_url: 'https://discord.com/channels/100000000000000000/100000000000000010/100000000000000099',
	transcript_url: 'https://cdn.discordapp.com/attachments/100000000000000010/100000000000000099/transcript-ticket-0412.html',
	messages: [
		{
			discord_id: '400000000000000004',
			name: 'Fourth Member',
			sent_at: '2026-11-10T20:55:00Z',
			text: 'Iemand zet spoilers van de nieuwe aflevering in #anime-talk, zonder spoilertag.',
		},
		{
			discord_id: '100000000000000001',
			name: 'Name Surname',
			sent_at: '2026-11-10T21:02:00Z',
			text: 'Dank je, ik kijk even mee.',
		},
		{
			discord_id: '300000000000000003',
			name: 'Third Member',
			sent_at: '2026-11-10T21:05:00Z',
			text: 'Sorry, ik dacht dat iedereen hem al gezien had.',
		},
		{
			discord_id: '100000000000000001',
			name: 'Name Surname',
			sent_at: '2026-11-10T21:08:00Z',
			text: 'Zet het voortaan tussen spoilertags, ook als de aflevering al een week uit is.',
		},
		{
			discord_id: '300000000000000003',
			name: 'Third Member',
			sent_at: '2026-11-10T21:10:00Z',
			text: 'Komt goed.',
		},
		{
			discord_id: '400000000000000004',
			name: 'Fourth Member',
			sent_at: '2026-11-10T21:12:00Z',
			text: 'Top, dank jullie.',
		},
	],
	ticket_participants: [
		{
			discord_id: '400000000000000004',
			name: 'Fourth Member',
			avatar_url: null,
			message_count: 2,
		},
		{
			discord_id: '300000000000000003',
			name: 'Third Member',
			avatar_url: null,
			message_count: 2,
		},
		{
			discord_id: '100000000000000001',
			name: 'Name Surname',
			avatar_url: null,
			message_count: 2,
		},
	],
};

// The people in the ticket who are members, as the members table gives them with their warns and a ban that stands:
// Name Surname closed it, Third Member has a yellow warn that counts.
const MEMBERS = [
	{
		id: 1,
		discord_id: '100000000000000001',
		rank: 'oyabun',
		in_server: true,
		warns: [],
		bans: [],
	},
	{
		id: 3,
		discord_id: '300000000000000003',
		rank: 'member',
		in_server: true,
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
];

const meta: Meta<typeof TicketPage> = {
	title: 'Dashboard/Members/TicketPage',
	component: TicketPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/leden/tickets/ticket/',
				query: { id: '412' },
			},
		},
		msw: [
			http.get('*/rest/v1/tickets', () => HttpResponse.json([TICKET])),
			http.get('*/rest/v1/members', () => HttpResponse.json(MEMBERS)),
		],
		docs: {
			description: {
				component: 'One closed Discord ticket: the start of the conversation, who was in it with a link to the dossier of each member, and what Discord says about it; at &deel=transcript the whole conversation, searchable, with the transcript to download.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof TicketPage>;

export const Default: Story = {};

export const Transcript: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: {
					id: '412',
					deel: 'transcript',
				},
			},
		},
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '999' },
			},
		},
		msw: [
			http.get('*/rest/v1/tickets', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
