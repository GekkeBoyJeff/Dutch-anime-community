import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS } from '@/modules/events/pages/EventPage/EventPage.stories';

import PackingPage from './PackingPage';

const meta: Meta<typeof PackingPage> = {
	title: 'Dashboard/Events/PackingPage',
	component: PackingPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/meenemen/',
				query: { id: '3' },
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PackingPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/packing_list', () => HttpResponse.json([])),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Missing: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/programme_items', () => HttpResponse.json([])),
			...EVENT_LIST_ANSWERS,
		],
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
