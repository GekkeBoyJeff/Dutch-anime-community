// Storybook stories for EventTeamOverview: the "Overzicht" of a published meetup for the event team, with how full it
// is, the programme, the facts of the day, where it is shared and the team's own sign-up (Default), and a draft with
// what it still needs before it can be published (Draft).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_NAMES, PROGRAMME } from '@/materials/dashboard/events/ProgrammeCard/ProgrammeCard.stories';
import { MEETUP } from '@/materials/dashboard/events/SignUpCard/SignUpCard.stories';

import EventTeamOverview from './EventTeamOverview';

const meta: Meta<typeof EventTeamOverview> = {
	title: 'Dashboard/Events/EventTeamOverview',
	component: EventTeamOverview,
	parameters: {
		layout: 'padded',
		// The programme and the team's own sign-up save by themselves.
		dashboard: true,
		docs: {
			description: {
				component: 'The "Overzicht" tab of a meetup or an online evening, for the event team: how full it is, the programme, the facts of the day and where it is shared, or for a draft what it still needs before it can be published. The team comes to meetups too, so its own place on the list is at the bottom.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		loadedEvent: MEETUP,
		programme: PROGRAMME,
		hostNames: HOST_NAMES,
		address: 'Voorbeeldstraat 12, Utrecht',
		contactName: 'Second Member',
		onSignUpSheetChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EventTeamOverview>;

export const Default: Story = {};

export const Draft: Story = {
	args: {
		loadedEvent: {
			...MEETUP,
			signedUp: 0,
			event: {
				...MEETUP.event,
				status: 'concept',
			},
		},
	},
};
