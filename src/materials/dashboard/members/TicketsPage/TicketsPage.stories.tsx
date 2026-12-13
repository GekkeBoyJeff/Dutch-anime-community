// Storybook stories for TicketsPage: "Leden › Tickets" with one ticket closed this week and two older ones, as the
// tickets table answers (Default), without any ticket (Empty), and when loading fails (Failed). Mock Service Worker
// answers the page's request.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import TicketsPage from './TicketsPage';

// The tickets, newest first, each with who was in it, as the tickets table gives them. The newest closed just now, so
// "Deze week", the filter the page opens with, always shows one.
const TICKETS = [
	{
		id: 415,
		number: 'ticket-0415',
		subject: 'Vraag over de ledenkaart',
		closed_at: new Date().toISOString(),
		closed_by_name: 'Second Member',
		closed_by_discord_id: '200000000000000002',
		ticket_participants: [
			{
				discord_id: '200000000000000002',
				name: 'Second Member',
				avatar_url: null,
			},
			{
				discord_id: '500000000000000005',
				name: 'Fifth Member',
				avatar_url: null,
			},
		],
	},
	{
		id: 412,
		number: 'ticket-0412',
		subject: 'Spoilers in #anime-talk',
		closed_at: '2026-11-10T21:40:00Z',
		closed_by_name: 'Name Surname',
		closed_by_discord_id: '100000000000000001',
		ticket_participants: [
			{
				discord_id: '100000000000000001',
				name: 'Name Surname',
				avatar_url: null,
			},
			{
				discord_id: '300000000000000003',
				name: 'Third Member',
				avatar_url: null,
			},
			{
				discord_id: '400000000000000004',
				name: 'Fourth Member',
				avatar_url: null,
			},
		],
	},
	{
		id: 388,
		number: 'ticket-0388',
		subject: 'Vraag over de meetup in Utrecht',
		closed_at: '2026-09-18T14:05:00Z',
		closed_by_name: 'Second Member',
		closed_by_discord_id: '200000000000000002',
		ticket_participants: [
			{
				discord_id: '200000000000000002',
				name: 'Second Member',
				avatar_url: null,
			},
			{
				discord_id: '300000000000000003',
				name: 'Third Member',
				avatar_url: null,
			},
		],
	},
];

const meta: Meta<typeof TicketsPage> = {
	title: 'Dashboard/Members/TicketsPage',
	component: TicketsPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/leden/tickets/',
			},
		},
		msw: [
			http.get('*/rest/v1/tickets', () => HttpResponse.json(TICKETS)),
		],
		docs: {
			description: {
				component: '"Leden › Tickets": the closed Discord tickets, this week or all of them, searched by name or subject. Amelia puts a ticket here once Ticket Tool closes it in Discord.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof TicketsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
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
