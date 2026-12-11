// Storybook stories for EventsCard: "Komend" with the con of today as one row (Default). Without events it says the
// agenda is empty.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { EVENTS_URL } from '@/lib/events/buildEventUrls';
import { CON_EVENT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import EventsCard from './EventsCard';

const meta: Meta<typeof EventsCard> = {
	title: 'Dashboard/Start/EventsCard',
	component: EventsCard,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'A card on "Start" with the coming events as short rows, each with how many signed up or the viewer\'s own place on the list, and a link to "Evenementen". "Agenda" for a member, "Komend" for the event team and the leaders.',
			},
		},
	},
	args: {
		title: 'Komend',
		link: {
			value: 'Evenementen',
			url: EVENTS_URL,
		},
		items: [CON_EVENT],
	},
};

export default meta;

type Story = StoryObj<typeof EventsCard>;

export const Default: Story = {};
