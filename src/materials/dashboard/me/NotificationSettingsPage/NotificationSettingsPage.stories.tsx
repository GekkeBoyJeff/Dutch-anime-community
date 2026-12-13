// Storybook stories for NotificationSettingsPage: "Jij › Meldingen" with reminders and mail switched off and every
// other kind on (Default), and the page when loading fails (Failed). Mock Service Worker answers the choices; a story
// does not save a switch.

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
		],
		docs: {
			description: {
				component: '"Jij › Meldingen": which kinds of notification you get as a push, each on or off and saved at once, and turning push on for the phone or browser you are using. "Mail" shows only for who may open "Berichten › Mail" or "Berichten › Formulieren": new mail, and what a visitor writes back by mail to a form.',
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
