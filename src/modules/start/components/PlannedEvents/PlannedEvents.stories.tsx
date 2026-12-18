// Storybook stories for PlannedEvents: "Op de planning" with the member's two own events first, then the others by date
// (Default), and the card in its place when nothing is planned (NothingPlanned).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PlannedEvents from './PlannedEvents';

const meta: Meta<typeof PlannedEvents> = {
	title: 'Dashboard/Start/PlannedEvents',
	component: PlannedEvents,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Op de planning" on a member\'s Start: the coming events as cards in a row you swipe or step through, the member\'s own first, with "Alles" to every event. With nothing planned one card says a notification follows and leads to the events the member went to.',
			},
		},
	},
	args: {
		items: [
			{
				title: 'Spelletjesmiddag',
				countdown: 'Over 10 dagen',
				timeLabel: 'Zo 29 nov · 13:00 – 18:00',
				placeLabel: 'Den Haag',
				placeholder: 'creative',
				status: {
					value: 'Aangemeld',
					tone: 'good',
					icon: 'check',
				},
				url: '/dashboard/evenementen/evenement/?id=21',
			},
			{
				title: 'Samen naar de bios',
				countdown: 'Over 17 dagen',
				timeLabel: 'Zo 6 dec · 14:30',
				placeLabel: 'Pathé Leiden',
				placeholder: 'creative',
				status: {
					value: 'Wachtlijst · plek 3',
					tone: 'yellow',
					icon: 'clock',
				},
				url: '/dashboard/evenementen/evenement/?id=22',
			},
			{
				title: 'Watchparty: Frieren',
				countdown: 'Over 2 dagen',
				timeLabel: 'Za 21 nov · 20:00',
				placeLabel: 'Online · Discord #bioscoop',
				placeholder: 'online',
				status: {
					value: '23 aangemeld',
					icon: 'users',
				},
				url: '/dashboard/evenementen/evenement/?id=23',
			},
			{
				title: 'Dutch Comic Con winter',
				countdown: 'Over 2 dagen',
				timeLabel: '21 – 22 november',
				placeLabel: 'Jaarbeurs Utrecht',
				placeholder: 'creative',
				status: { value: 'Kom langs bij de stand' },
				url: '/dashboard/evenementen/evenement/?id=24',
			},
			{
				title: 'Anime-avond',
				countdown: 'Over 7 dagen',
				timeLabel: 'Elke donderdag · 20:00',
				placeLabel: 'Online · Discord #bioscoop',
				placeholder: 'online',
				status: {
					value: '31 aangemeld',
					icon: 'users',
				},
				url: '/dashboard/evenementen/evenement/?id=25',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof PlannedEvents>;

export const Default: Story = {};

export const NothingPlanned: Story = {
	args: {
		items: [],
	},
};
