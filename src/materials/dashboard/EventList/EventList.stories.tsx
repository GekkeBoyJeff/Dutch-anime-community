// Storybook stories for EventList: what is coming per month with how each event stands for the event team (Default), the
// same for a member, whose rows end with an arrow (Member), a draft whose days are not chosen yet (Undated), and what has
// been (Past). On a phone the same rows stand per day.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { MenuItem } from '@/materials/components/Menu/Menu';

import EventList from './EventList';

const meta: Meta<typeof EventList> = {
	title: 'Dashboard/EventList',
	component: EventList,
	parameters: {
		dashboardPanel: true,
		docs: {
			description: {
				component: 'Events in the dashboard, one row per event. From a tablet up in fixed columns per month: the date, what it is, how it stands, its picture and the ⋯ menu or an arrow; on a phone the date is a heading above the events of that day. `status` says how an event stands, in two short lines that a phone joins into one; what has been (`variant="past"`) has a line around its rows.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventList>;

// The ⋯ menu the event team has on every row.
const ACTIONS: MenuItem[] = [
	{
		label: 'Aanpassen',
		icon: 'edit',
		url: '/dashboard/evenementen/plannen/?id=1',
	},
	{
		label: 'Dupliceren',
		icon: 'copy',
		url: '/dashboard/evenementen/plannen/?kopie=1',
	},
	{
		label: 'Verwijderen',
		icon: 'trash',
		isDanger: true,
	},
];

export const Default: Story = {
	args: {
		items: [
			{
				id: '1',
				title: 'Watchparty: Frieren',
				kind: 'online',
				startsAt: '2026-11-21T20:00:00+01:00',
				place: 'Discord #bioscoop',
				status: {
					value: '23 aangemeld',
					detail: 'Geen limiet',
				},
				url: '/dashboard/evenementen/evenement/?id=1',
				actions: ACTIONS,
			},
			{
				id: '2',
				title: 'Dutch Comic Con winter',
				kind: 'con',
				startsAt: '2026-11-21T10:00:00+01:00',
				endsAt: '2026-11-22T17:00:00+01:00',
				place: 'Jaarbeurs Utrecht',
				photoUrl: '/media/spelletjesmiddag.webp',
				status: {
					value: '10 staff',
					detail: '1 gat in het rooster',
					tone: 'warning',
					icon: 'warning',
				},
				url: '/dashboard/evenementen/evenement/?id=2',
				actions: ACTIONS,
			},
			{
				id: '3',
				title: 'Anime-avond',
				kind: 'online',
				startsAt: '2026-11-26T20:00:00+01:00',
				isWeekly: true,
				place: 'Discord #bioscoop',
				status: { value: '31 aangemeld' },
				url: '/dashboard/evenementen/evenement/?id=3',
				actions: ACTIONS,
			},
			{
				id: '4',
				title: 'Spelletjesmiddag',
				kind: 'meetup',
				startsAt: '2026-11-29T13:00:00+01:00',
				endsAt: '2026-11-29T18:00:00+01:00',
				place: 'Den Haag',
				photoUrl: '/media/spelletjesmiddag.webp',
				status: {
					value: '14 van 20',
					detail: 'Nog 6 plekken',
					progress: {
						value: 14,
						max: 20,
						ariaLabel: '14 van 20 plekken bezet',
					},
				},
				url: '/dashboard/evenementen/evenement/?id=4',
				actions: ACTIONS,
			},
			{
				id: '5',
				title: 'Samen naar de bios',
				kind: 'meetup',
				startsAt: '2026-12-06T14:30:00+01:00',
				place: 'Pathé Leiden',
				status: {
					value: 'Vol',
					detail: '3 op de wachtlijst',
					tone: 'warning',
					icon: 'warning',
				},
				url: '/dashboard/evenementen/evenement/?id=5',
				actions: ACTIONS,
			},
			{
				id: '6',
				title: 'Kerst-watchparty',
				kind: 'online',
				startsAt: '2026-12-19T20:00:00+01:00',
				place: 'Discord #bioscoop',
				status: {
					value: 'Concept',
					detail: 'Nog niet gepubliceerd',
					tone: 'muted',
					icon: 'edit',
				},
				url: '/dashboard/evenementen/evenement/?id=6',
				actions: ACTIONS,
			},
			{
				id: '7',
				title: 'Heroes Made in Asia',
				kind: 'con',
				startsAt: '2027-03-12T10:00:00+01:00',
				endsAt: '2027-03-14T17:00:00+01:00',
				place: 'Evenementenhal Gorinchem',
				status: {
					value: '4 staff',
					detail: 'Rooster rond',
					tone: 'good',
					icon: 'success',
				},
				url: '/dashboard/evenementen/evenement/?id=7',
				actions: ACTIONS,
			},
		],
	},
};

export const Member: Story = {
	args: {
		items: [
			{
				id: '1',
				title: 'Watchparty: Frieren',
				kind: 'online',
				startsAt: '2026-11-21T20:00:00+01:00',
				place: 'Discord #bioscoop',
				status: {
					value: '23 gaan',
					detail: 'Aanmelden kan',
				},
				url: '/dashboard/evenementen/evenement/?id=1',
			},
			{
				id: '2',
				title: 'Dutch Comic Con winter',
				kind: 'con',
				startsAt: '2026-11-21T10:00:00+01:00',
				endsAt: '2026-11-22T17:00:00+01:00',
				place: 'Jaarbeurs Utrecht',
				status: {
					value: 'Kom langs',
					detail: 'Stand F12',
				},
				url: '/dashboard/evenementen/evenement/?id=2',
			},
			{
				id: '4',
				title: 'Spelletjesmiddag',
				kind: 'meetup',
				startsAt: '2026-11-29T13:00:00+01:00',
				endsAt: '2026-11-29T18:00:00+01:00',
				place: 'Den Haag',
				photoUrl: '/media/spelletjesmiddag.webp',
				status: {
					value: 'Je bent aangemeld',
					detail: 'Nog 6 plekken',
					tone: 'good',
					icon: 'success',
				},
				url: '/dashboard/evenementen/evenement/?id=4',
			},
			{
				id: '5',
				title: 'Samen naar de bios',
				kind: 'meetup',
				startsAt: '2026-12-06T14:30:00+01:00',
				place: 'Pathé Leiden',
				status: {
					value: 'Wachtlijst',
					detail: 'Jij bent plek 3',
					tone: 'warning',
					icon: 'clock',
				},
				url: '/dashboard/evenementen/evenement/?id=5',
			},
		],
	},
};

// A new edition saved before its days were chosen stands under a heading of its own.
export const Undated: Story = {
	args: {
		items: [
			{
				id: '41',
				title: 'Dutch Comic Con Winter 2027',
				kind: 'con',
				place: 'Jaarbeurs Utrecht',
				status: {
					value: 'Concept',
					detail: 'De dagen ontbreken nog',
					tone: 'muted',
					icon: 'edit',
				},
				url: '/dashboard/evenementen/nieuwe-editie/?id=41',
				actions: ACTIONS,
			},
		],
	},
};

export const Past: Story = {
	args: {
		variant: 'past',
		items: [
			{
				id: '8',
				title: 'Halloween-watchparty',
				kind: 'online',
				startsAt: '2026-10-31T20:00:00+01:00',
				place: 'Discord #bioscoop',
				status: { value: '31 kwamen' },
				url: '/dashboard/evenementen/evenement/?id=8',
			},
			{
				id: '9',
				title: 'Dutch Comic Con zomer',
				kind: 'con',
				startsAt: '2026-06-20T10:00:00+02:00',
				endsAt: '2026-06-21T17:00:00+02:00',
				place: 'Jaarbeurs Utrecht',
				photoUrl: '/media/spelletjesmiddag.webp',
				status: { value: '349 standbezoeken' },
				url: '/dashboard/evenementen/evenement/?id=9',
			},
		],
	},
};
