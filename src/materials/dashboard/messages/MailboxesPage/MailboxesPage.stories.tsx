// Storybook stories for MailboxesPage: "Berichten › Mailboxen" with three mailboxes, one with a holder, one without and
// never fetched, and one whose sign-in fails (Default), and the page when loading fails (Failed). Mock Service Worker
// answers the mailboxes and the members a mailbox can go to.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MailboxesPage from './MailboxesPage';

// The mailboxes in order of address, as the mailboxes table gives them. mail-sync skips partners@ until paused_until,
// which lies far ahead so the story keeps showing its failed sign-in.
const MAILBOXES = [
	{
		id: 1,
		address: 'contact@example.com',
		member_id: 1,
		last_synced_at: '2026-12-10T19:58:00Z',
		paused_until: null,
		last_error: null,
	},
	{
		id: 2,
		address: 'partners@example.com',
		member_id: 2,
		last_synced_at: '2026-12-09T08:15:00Z',
		paused_until: '2099-01-01T00:00:00Z',
		last_error: 'Inloggen geweigerd: het wachtwoord klopt niet.',
	},
	{
		id: 3,
		address: 'pers@example.com',
		member_id: null,
		last_synced_at: null,
		paused_until: null,
		last_error: null,
	},
];

// The members of rank yakuza or higher a mailbox can go to, as list_mailbox_holders() gives them.
const HOLDERS = [
	{
		id: 1,
		name: 'Name Surname',
	},
	{
		id: 2,
		name: 'Second Member',
	},
	{
		id: 3,
		name: 'Third Member',
	},
];

const meta: Meta<typeof MailboxesPage> = {
	title: 'Dashboard/Messages/MailboxesPage',
	component: MailboxesPage,
	parameters: {
		layout: 'padded',
		dashboard: 'web-developer',
		nextjs: {
			navigation: {
				pathname: '/dashboard/berichten/mailboxen/',
			},
		},
		msw: [
			http.get('*/rest/v1/mailboxes', () => HttpResponse.json(MAILBOXES)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json(HOLDERS)),
		],
		docs: {
			description: {
				component: '"Berichten › Mailboxen", for the web developers: who holds each mailbox of DAC, when mail-sync last fetched it, and whether signing in to it fails.',
			},
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MailboxesPage>;

export const Default: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
