// Storybook stories for NotificationsPage: "Meldingen" with three unread notifications of today and three older unread
// ones (Default), without any notification (Empty), and the page when loading fails (Failed). Mock Service Worker
// answers the notifications.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MILLISECONDS_PER_MINUTE } from '@/lib/durations';

import NotificationsPage from './NotificationsPage';

// The unread notifications, newest first, as the notifications table gives them; the story of the bell's panel
// answers with them too. A notification of today shows as "10 min" or "2 uur", so the three new ones came a little
// before the story opens; the older ones have fixed days.
export const NOTIFICATIONS = [
	{
		id: 106,
		kind: 'forms',
		title: 'Nieuw formulier: Ik wil helpen op de stand',
		body: 'Name Surname · Help mee',
		href: '/dashboard/berichten/?id=7',
		created_at: new Date(Date.now() - 2 * MILLISECONDS_PER_MINUTE).toISOString(),
	},
	{
		id: 105,
		kind: 'expense_claims',
		title: 'Je declaratie is betaald',
		body: '€ 24,50 voor de huur van het busje.',
		href: '/dashboard/jij/declaraties/',
		created_at: new Date(Date.now() - 10 * MILLISECONDS_PER_MINUTE).toISOString(),
	},
	{
		id: 104,
		kind: 'events',
		title: 'Nieuw evenement: Meetup Utrecht',
		body: 'Meld je aan, er zijn nog 12 plekken.',
		href: '/dashboard/evenementen/',
		created_at: new Date(Date.now() - 120 * MILLISECONDS_PER_MINUTE).toISOString(),
	},
	{
		id: 103,
		kind: 'internal_roles',
		title: 'Je bent nu redacteur',
		body: 'Je kunt Inhoud en Evenementen nu bewerken.',
		href: '/dashboard/inhoud/',
		created_at: '2026-12-08T09:40:00Z',
	},
	{
		id: 102,
		kind: 'surveys',
		title: 'Nieuwe enquête: Wat wil je volgend jaar doen?',
		body: null,
		href: '/enquete/?id=12',
		created_at: '2026-12-02T18:00:00Z',
	},
	{
		id: 101,
		kind: 'mail',
		title: 'Nieuwe mail op info@',
		body: 'Comic Con · Vraag over sponsoring',
		href: '/dashboard/berichten/mail/?id=11',
		created_at: '2026-11-28T14:00:00Z',
	},
];

const meta: Meta<typeof NotificationsPage> = {
	title: 'Dashboard/Notifications/NotificationsPage',
	component: NotificationsPage,
	// NOTIFICATIONS is shared data, not a story.
	excludeStories: ['NOTIFICATIONS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/meldingen/',
			},
		},
		msw: [
			http.get('*/rest/v1/notifications', () => HttpResponse.json(NOTIFICATIONS)),
		],
		docs: {
			description: {
				component: '"Meldingen": your notifications as a page of their own, where the bell on a phone and a tablet leads; opening one counts as reading it. A computer opens them in the bell\'s panel instead.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NotificationsPage>;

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
