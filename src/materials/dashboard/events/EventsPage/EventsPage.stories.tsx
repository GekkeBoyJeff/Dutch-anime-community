// Storybook stories for EventsPage: "Evenementen › Overzicht" with what is coming per month (the weekly online
// evening, the con of today with its staff and gap, the full meetup and the draft) and the picnic and the con before
// under "Geweest" (Default), the same as a member sees it (Member), a search that finds nothing (NothingFound), an
// agenda without events (Empty), and the page when loading fails (Failed). Mock Service Worker answers the events, the
// sign-ups, and for the cons their staff, roster and visits.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS, EVENT_ROWS } from '@/materials/dashboard/events/EventPage/EventPage.stories';

import EventsPage from './EventsPage';

const meta: Meta<typeof EventsPage> = {
	title: 'Dashboard/Events/EventsPage',
	component: EventsPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/',
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
			description: {
				component: '"Evenementen › Overzicht": one row for every event that is coming, per month (on a phone per day), with filters per kind and a search, then what has been this year. With edit access each event has its ⋯ menu and the header "Nieuw evenement".',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventsPage>;

export const Default: Story = {};

// The database gives a member no drafts, no staff and no roster.
export const Member: Story = {
	parameters: {
		dashboard: 'member',
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_ROWS.filter((row) => row.status === 'published'))),
			http.get('*/rest/v1/staff', () => HttpResponse.json([])),
			http.get('*/rest/v1/blocks', () => HttpResponse.json([])),
			...EVENT_LIST_ANSWERS,
		],
	},
};

// What is searched is not an arg of the page, so the story types it.
export const NothingFound: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.type(await canvas.findByLabelText('Zoek een evenement'), 'karaoke');
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
			http.get('*/rest/v1/signups', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
