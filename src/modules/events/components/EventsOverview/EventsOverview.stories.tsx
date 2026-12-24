import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { EVENT_LIST_ANSWERS } from '@/modules/events/pages/EventPage/EventPage.stories';

import EventsOverview from './EventsOverview';

const meta: Meta<typeof EventsOverview> = {
	title: 'Dashboard/Events/EventsOverview',
	component: EventsOverview,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/',
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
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
