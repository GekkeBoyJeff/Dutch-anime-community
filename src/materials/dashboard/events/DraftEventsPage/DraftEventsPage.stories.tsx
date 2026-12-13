// Storybook stories for DraftEventsPage: "Evenementen › Concepten" with the draft that is being planned (Default),
// without drafts (Empty), and the page when loading fails (Failed). Mock Service Worker answers the events, the
// sign-ups, and for the cons their staff, roster and visits: the page shows a part of the same list as "Overzicht".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS, EVENT_ROWS } from '@/materials/dashboard/events/EventPage/EventPage.stories';

import DraftEventsPage from './DraftEventsPage';

const meta: Meta<typeof DraftEventsPage> = {
	title: 'Dashboard/Events/DraftEventsPage',
	component: DraftEventsPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/concepten/',
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
			description: {
				component: '"Evenementen › Concepten": the events still being planned, each with its ⋯ menu. Only the event team sees this page and its rows.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof DraftEventsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_ROWS.filter((row) => row.status === 'published'))),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
