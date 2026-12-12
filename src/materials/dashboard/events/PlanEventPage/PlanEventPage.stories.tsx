// Storybook stories for PlanEventPage: the empty form of a new event, which loads nothing (Default), the form of the con
// of today with its day, roster settings and staff (Con), the form of the published meetup with people on its list and
// € 3 at the door (Published), an event that does not exist (Missing), and the form when loading fails (Failed). Mock Service Worker
// answers the event, its address and programme, and for the con its settings (.single(), one object), days and staff.
// Never press "Opslaan", "Opslaan als concept", "Publiceren" or "Verwijderen": they save.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { EVENT_ANSWERS } from '@/materials/dashboard/events/EventPage/EventPage.stories';

import PlanEventPage from './PlanEventPage';

const meta: Meta<typeof PlanEventPage> = {
	title: 'Dashboard/Events/PlanEventPage',
	component: PlanEventPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/plannen/',
				query: {},
			},
		},
		msw: EVENT_ANSWERS,
		docs: {
			description: {
				component: '"Nieuw evenement" and "Aanpassen": the event form, with beside it how the event will look on the site and what is still needed to publish. ?id= changes an event, ?kopie= starts from a copy; a con also plans its days, roster and staff here.',
			},
			story: {
				inline: false,
				height: '72rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PlanEventPage>;

export const Default: Story = {};

export const Con: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '3' },
			},
		},
	},
};

export const Published: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '2' },
			},
		},
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
	},
};

export const Failed: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '3' },
			},
		},
		msw: [],
	},
};
