// Storybook stories for ConsPage: "Cons" with four conventions, with a stand, events or both, and with and without a
// next edition, as the conventions table answers with their editions (Default), for who may read "Cons" but not change
// it, so without "Nieuwe conventie" (ReadOnly), without any convention (Empty), and when loading fails (Failed). Mock
// Service Worker answers the page's requests.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import ConsPage from './ConsPage';

// Next year, so an edition then is still to come whenever the story is opened.
const NEXT_YEAR = new Date().getFullYear() + 1;
const LAST_YEAR = NEXT_YEAR - 2;

// One edition as the conventions table embeds it: its stand, and its event.
const buildEdition = (id: number, name: string, startsAt: string, endsAt: string, stand: string | null = null) => ({
	stand,
	events: {
		id,
		name,
		starts_at: startsAt,
		ends_at: endsAt,
	},
});

// The conventions by name, each with its editions, as the conventions table gives them.
export const CONVENTIONS = [
	{
		id: 2,
		name: 'AnimeCon',
		short_name: 'AnimeCon',
		colour: 'purple',
		logo_path: null,
		has_stand: false,
		has_events: true,
		place: 'World Forum, Den Haag',
		address: null,
		editions_per_year: 1,
		website: 'animecon.nl',
		contact_member_id: 2,
		created_at: '2026-01-10T12:00:00Z',
		con_editions: [
			buildEdition(21, `AnimeCon ${LAST_YEAR}`, `${LAST_YEAR}-05-09T08:00:00Z`, `${LAST_YEAR}-05-11T17:00:00Z`),
			buildEdition(22, `AnimeCon ${NEXT_YEAR}`, `${NEXT_YEAR}-05-07T08:00:00Z`, `${NEXT_YEAR}-05-09T17:00:00Z`),
		],
	},
	{
		id: 1,
		name: 'Dutch Comic Con',
		short_name: 'DCC',
		colour: 'plum',
		logo_path: null,
		has_stand: true,
		has_events: true,
		place: 'Jaarbeurs Utrecht',
		address: 'Jaarbeursplein 6, Utrecht',
		editions_per_year: 2,
		website: 'dutchcomiccon.com',
		contact_member_id: 1,
		created_at: '2026-01-10T12:00:00Z',
		con_editions: [
			buildEdition(11, `Dutch Comic Con Winter ${LAST_YEAR}`, `${LAST_YEAR}-12-12T08:00:00Z`, `${LAST_YEAR}-12-13T17:00:00Z`, 'F12'),
			buildEdition(12, `Dutch Comic Con Zomer ${NEXT_YEAR}`, `${NEXT_YEAR}-06-12T08:00:00Z`, `${NEXT_YEAR}-06-13T17:00:00Z`, 'F12'),
		],
	},
	{
		id: 3,
		name: 'Elfia',
		short_name: 'Elfia',
		colour: 'green',
		logo_path: null,
		has_stand: true,
		has_events: false,
		place: 'Kasteel de Haar, Haarzuilens',
		address: null,
		editions_per_year: 1,
		website: null,
		contact_member_id: 2,
		created_at: '2026-02-01T12:00:00Z',
		con_editions: [
			buildEdition(31, `Elfia ${LAST_YEAR}`, `${LAST_YEAR}-04-19T08:00:00Z`, `${LAST_YEAR}-04-20T17:00:00Z`),
		],
	},
	{
		id: 4,
		name: 'Fantasy Fest',
		short_name: 'FF',
		colour: 'plum',
		logo_path: null,
		has_stand: true,
		has_events: false,
		place: 'Ahoy, Rotterdam',
		address: null,
		editions_per_year: 1,
		website: null,
		contact_member_id: null,
		created_at: '2026-03-01T12:00:00Z',
		con_editions: [],
	},
];

// Who keeps the contact, as cons_people() gives them.
export const CONS_PEOPLE = [
	{
		member_id: 1,
		name: 'Name Surname',
		avatar_url: null,
	},
	{
		member_id: 2,
		name: 'Other Name',
		avatar_url: null,
	},
];

const meta: Meta<typeof ConsPage> = {
	title: 'Dashboard/Cons/ConsPage',
	component: ConsPage,
	excludeStories: ['CONVENTIONS', 'CONS_PEOPLE'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/cons/',
			},
		},
		msw: [
			http.get('*/rest/v1/conventions', () => HttpResponse.json(CONVENTIONS)),
			http.post('*/rest/v1/rpc/cons_people', () => HttpResponse.json(CONS_PEOPLE)),
		],
		docs: {
			description: {
				component: '"Cons": every convention DAC goes to, with what DAC does there (a stand, events or both), its next edition, how many editions it had and who at DAC keeps the contact; a search and a filter on what DAC does, where a convention with both counts under both. "Nieuwe conventie" makes one and opens it.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ConsPage>;

export const Default: Story = {};

export const ReadOnly: Story = {
	parameters: {
		dashboard: 'member',
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/conventions', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
