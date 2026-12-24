import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import NotificationSettingsPage from './NotificationSettingsPage';

// The member's choices as the notification_preferences table gives them: only the kinds they changed have a row, and a
// kind without one is on.
const CHOICES = [
	{
		kind: 'reminders',
		push: false,
	},
	{
		kind: 'mail',
		push: false,
	},
	{
		kind: 'events',
		push: true,
	},
];

const meta: Meta<typeof NotificationSettingsPage> = {
	title: 'Dashboard/Me/NotificationSettingsPage',
	component: NotificationSettingsPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/jij/meldingen/',
			},
		},
		msw: [
			http.get('*/rest/v1/notification_preferences', () => HttpResponse.json(CHOICES)),
			http.get('*/rest/v1/push_subscriptions', () => HttpResponse.json([])),
		],
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NotificationSettingsPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
