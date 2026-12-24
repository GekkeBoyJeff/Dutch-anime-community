import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { NOTIFICATIONS } from '@/modules/notifications/pages/NotificationsPage/NotificationsPage.stories';

import NotificationsPanel from './NotificationsPanel';

const meta: Meta<typeof NotificationsPanel> = {
	title: 'Dashboard/Notifications/NotificationsPanel',
	component: NotificationsPanel,
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/notifications', () => HttpResponse.json(NOTIFICATIONS)),
		],
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		open: true,
		onOpenChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof NotificationsPanel>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/notifications', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
