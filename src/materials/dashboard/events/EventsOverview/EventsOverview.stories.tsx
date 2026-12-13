// Storybook stories for EventsOverview: the list of "Overzicht", with filters, what is coming per month and "Geweest"
// (Default), the same list narrowed to the drafts, as "Concepten" shows it (DraftsOnly), and the list when loading
// fails (Failed). Mock Service Worker answers the events, the sign-ups, and for the cons their staff, roster and visits.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { EVENT_LIST_ANSWERS } from '@/materials/dashboard/events/EventPage/EventPage.stories';

import EventsOverview from './EventsOverview';

const meta: Meta<typeof EventsOverview> = {
	title: 'Dashboard/Events/EventsOverview',
	component: EventsOverview,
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
				component: '"Evenementen › Overzicht" and "Concepten": what is coming per month as a timeline, then what has been. Everyone reads it; with edit access each event gets the ⋯ menu ("Aanpassen", "Dupliceren", "Verwijderen") and the header "Nieuw evenement".',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		isDraftsOnly: false,
	},
};

export default meta;

type Story = StoryObj<typeof EventsOverview>;

export const Default: Story = {};

export const DraftsOnly: Story = {
	args: {
		isDraftsOnly: true,
	},
	parameters: {
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/concepten/',
			},
		},
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
