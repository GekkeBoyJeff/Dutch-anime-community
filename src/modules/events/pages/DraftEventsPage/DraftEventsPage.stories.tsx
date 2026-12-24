import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS, EVENT_ROWS } from '@/modules/events/pages/EventPage/EventPage.stories';

import DraftEventsPage from './DraftEventsPage';

const meta: Meta<typeof DraftEventsPage> = {
	title: 'Dashboard/Events/DraftEventsPage',
	component: DraftEventsPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/concepten/',
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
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
