import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_NAMES, MEETUP, PROGRAMME } from '@/modules/events/eventsStoryData';

import EventTeamOverview from './EventTeamOverview';

const meta: Meta<typeof EventTeamOverview> = {
	title: 'Dashboard/Events/EventTeamOverview',
	component: EventTeamOverview,
	parameters: {
		// The programme and the team's own sign-up save by themselves.
		dashboard: true,
		docs: {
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
