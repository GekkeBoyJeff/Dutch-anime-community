// Storybook stories for DownloadOwnData: the row "Download wat we van je hebben", whose dialog makes the file
// (Default). Mock Service Worker answers what the file holds: the member's row, their internal roles, their choices for
// a push, their notifications and their installs for push.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { OWN_MEMBER } from '@/materials/dashboard/me/OwnOverviewPage/OwnOverviewPage.stories';

import DownloadOwnData from './DownloadOwnData';

const meta: Meta<typeof DownloadOwnData> = {
	title: 'Dashboard/Me/DownloadOwnData',
	component: DownloadOwnData,
	parameters: {
		list: true,
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/members', () => HttpResponse.json(OWN_MEMBER)),
			http.get('*/rest/v1/member_internal_roles', () => HttpResponse.json([])),
			http.get('*/rest/v1/notification_preferences', () => HttpResponse.json([])),
			http.get('*/rest/v1/notifications', () => HttpResponse.json([])),
			http.get('*/rest/v1/push_subscriptions', () => HttpResponse.json([])),
		],
		docs: {
			description: {
				component: 'Downloading what DAC keeps about you, on "Jij › Gegevens" ("Download wat we van je hebben", with a line under it) and on "Jij › Overzicht" ("Download je gegevens"): the row, and the dialog that asks before it makes one file with your card, your details and your notifications.',
			},
			story: {
				inline: false,
				height: '28rem',
			},
		},
	},
	args: {
		title: 'Download wat we van je hebben',
		sub: 'Een bestand met je kaart, je gegevens en je meldingen',
	},
};

export default meta;

type Story = StoryObj<typeof DownloadOwnData>;

export const Default: Story = {};
