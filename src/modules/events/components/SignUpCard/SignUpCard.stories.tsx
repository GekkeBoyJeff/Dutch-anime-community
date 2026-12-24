import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import type { LoadedEvent } from '@/modules/events/data/events';
import { EVENTS, MEETUP } from '@/modules/events/eventsStoryData';

import SignUpCard from './SignUpCard';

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
	parameters: {
		// Signing up, taking a spot and cancelling save from the card's sheets.
		dashboard: true,
		column: 4,
		docs: {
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
