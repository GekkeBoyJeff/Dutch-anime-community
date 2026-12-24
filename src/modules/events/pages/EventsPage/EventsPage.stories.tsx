import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS, EVENT_ROWS } from '@/modules/events/pages/EventPage/EventPage.stories';

import EventsPage from './EventsPage';

const meta: Meta<typeof EventsPage> = {
	title: 'Dashboard/Events/EventsPage',
	component: EventsPage,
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
