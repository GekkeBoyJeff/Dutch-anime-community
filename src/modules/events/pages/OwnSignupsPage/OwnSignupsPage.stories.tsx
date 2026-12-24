import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_LIST_ANSWERS, SIGNUP_ROWS } from '@/modules/events/pages/EventPage/EventPage.stories';

import OwnSignupsPage from './OwnSignupsPage';

const meta: Meta<typeof OwnSignupsPage> = {
	title: 'Dashboard/Events/OwnSignupsPage',
	component: OwnSignupsPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/aanmeldingen/',
			},
		},
		msw: EVENT_LIST_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof OwnSignupsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/signups', () => HttpResponse.json(SIGNUP_ROWS.filter((row) => row.member_id !== 1))),
			...EVENT_LIST_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
