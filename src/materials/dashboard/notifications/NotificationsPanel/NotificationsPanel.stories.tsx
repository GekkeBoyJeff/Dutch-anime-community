// Storybook stories for NotificationsPanel: the bell's panel, open, with the notifications of "Meldingen", two new ones
// of today and three older ones that were read, so "Alles gelezen" shows (Default), without any notification (Empty),
// and the panel when loading fails (Failed). Mock Service Worker answers the notifications, which the panel loads once
// it is open.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import { NOTIFICATIONS } from '@/materials/dashboard/notifications/NotificationsPage/NotificationsPage.stories';

import NotificationsPanel from './NotificationsPanel';

const meta: Meta<typeof NotificationsPanel> = {
	title: 'Dashboard/Notifications/NotificationsPanel',
	component: NotificationsPanel,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/notifications', () => HttpResponse.json(NOTIFICATIONS)),
		],
		docs: {
			description: {
				component: 'The bell\'s panel beside the menu, on a tablet and a computer: the member\'s notifications, "Alles gelezen" while some are new, and the way to what they get in "Jij › Meldingen". It loads the notifications once it opens.',
			},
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
