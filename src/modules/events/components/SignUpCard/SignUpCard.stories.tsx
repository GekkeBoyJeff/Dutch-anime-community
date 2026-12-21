// Storybook stories for SignUpCard: the meetup the viewer can still sign up for (Default), signed up with the address
// and "In je agenda" (SignedUp), second on the waiting list once it is full (Waitlist), a spot offered from the waiting
// list (Offered), and full without a waiting list (Closed). The sheets open from the card's buttons, or with `sheet` in
// the controls. Below the desktop width the card hides what the page's button in the tab bar does instead. Never
// confirm a sheet or press "In je agenda": they save or download.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import type { LoadedEvent } from '@/modules/events/data/events';
import { EVENTS } from '@/modules/events/pages/EventPage/EventPage.stories';

import SignUpCard from './SignUpCard';

const [, MEETUP_ROW] = EVENTS;

// The meetup of the events list far ahead, with room for twelve and a contribution at the door, as the events list
// loads it: 7 spots taken, and the viewer (member 1) not on its list yet.
export const MEETUP: LoadedEvent = {
	event: {
		...MEETUP_ROW,
		signup_limit: 12,
	},
	startsAt: new Date(MEETUP_ROW.starts_at),
	endsAt: new Date(MEETUP_ROW.ends_at),
	isPast: false,
	signedUp: 7,
	waiting: 0,
	offered: 0,
	isFull: false,
	ownMemberId: 1,
	isOwnStaff: false,
};

// The same meetup with every spot taken and two people waiting.
const FULL_MEETUP: LoadedEvent = {
	...MEETUP,
	signedUp: 12,
	waiting: 2,
	isFull: true,
};

const meta: Meta<typeof SignUpCard> = {
	title: 'Dashboard/Events/SignUpCard',
	component: SignUpCard,
	// MEETUP is shared data, not a story: EventTeamOverview and DeleteEventDialog show the same meetup.
	excludeStories: ['MEETUP'],
	parameters: {
		layout: 'padded',
		// Signing up, taking a spot and cancelling save from the card's sheets.
		dashboard: true,
		column: 4,
		docs: {
			description: {
				component: 'The card on an event\'s page where a member signs up, sees that they are on the list or the waiting list, adds the event to their calendar and cancels. Each step asks in a dialog, which on a phone is a sheet that slides up.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		loadedEvent: MEETUP,
		programme: [],
		onSheetChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SignUpCard>;

export const Default: Story = {};

export const SignedUp: Story = {
	args: {
		loadedEvent: {
			...MEETUP,
			ownStatus: 'signed_up',
		},
		address: 'Voorbeeldstraat 12, Utrecht',
	},
};

export const Waitlist: Story = {
	args: {
		loadedEvent: {
			...FULL_MEETUP,
			ownStatus: 'waitlist',
			ownPlace: 2,
		},
	},
};

export const Offered: Story = {
	args: {
		loadedEvent: {
			...FULL_MEETUP,
			signedUp: 11,
			offered: 1,
			ownStatus: 'offered',
			// The offer runs for 24 hours from when the spot came free; here it came free an hour ago.
			ownOfferExpiresAt: new Date(Date.now() + 23 * MILLISECONDS_PER_HOUR),
		},
	},
};

export const Closed: Story = {
	args: {
		loadedEvent: {
			...FULL_MEETUP,
			waiting: 0,
			event: {
				...MEETUP.event,
				has_waitlist: false,
			},
		},
	},
};
