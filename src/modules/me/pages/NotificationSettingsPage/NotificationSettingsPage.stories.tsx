// Storybook stories for NotificationSettingsPage: "Jij › Meldingen" with reminders and mail switched off and every
// other kind on, on a device that gets no pushes yet (Default), and the page when loading fails (Failed). Mock Service
// Worker answers the choices, and push_subscriptions with no stored subscription; a story does not save a switch.
// Storybook's browser holds no push subscription of its own (its only service worker is Mock Service Worker's), so the
// registered state cannot be shown in Storybook: only a browser with a stored subscription, such as the app on a phone,
// shows "Dit apparaat krijgt meldingen." in place of the button. Neither can a story show the line for a browser
// without Web Push, or the browser asking for permission when a switch is turned on.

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
		layout: 'padded',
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
			description: {
				component: '"Jij › Meldingen": which kinds of notification you get as a push, each on or off and saved at once, and whether the phone or browser you are using gets them: "Dit apparaat krijgt meldingen." once its subscription is stored, otherwise the button that turns push on for it. Turning a kind on while the device gets no pushes yet turns push on for it in the same click. "Formulieren" shows only for who may open "Berichten › Formulieren": a new form from the site. "Mail" shows only for who may open "Berichten › Mail" or "Berichten › Formulieren": new mail, and what a visitor writes back by mail to a form. Storybook\'s browser has no push subscription of its own, so every story here shows the button.',
			},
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
