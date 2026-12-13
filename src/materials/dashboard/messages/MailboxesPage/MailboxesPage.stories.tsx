// Storybook stories for MailboxesPage: "Berichten › Mailboxen" with four mailboxes, one with one holder, one with two,
// one whose sign-in fails, and one without a holder that was never fetched (Default), and the page when loading fails
// (Failed). Mock Service Worker answers the mailboxes with their holders, the members a mailbox can go to, and saving
// the holders chosen in the dialog.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MailboxesPage from './MailboxesPage';

// The mailboxes in order of address, as the mailboxes table gives them with their holders. mail-sync skips partners@
// until paused_until, which lies far ahead so the story keeps showing its failed sign-in.
const MAILBOXES = [
	{
		id: 1,
		address: 'contact@example.com',
		last_synced_at: '2026-12-10T19:58:00Z',
		paused_until: null,
		last_error: null,
		holders: [
			{
				member_id: 1,
			},
		],
	},
	{
		id: 2,
		address: 'info@example.com',
		last_synced_at: '2026-12-10T19:58:00Z',
		paused_until: null,
		last_error: null,
		holders: [
			{
				member_id: 1,
			},
			{
				member_id: 2,
			},
		],
	},
	{
		id: 3,
		address: 'partners@example.com',
		last_synced_at: '2026-12-09T08:15:00Z',
		paused_until: '2099-01-01T00:00:00Z',
		last_error: 'Inloggen geweigerd: het wachtwoord klopt niet.',
		holders: [
			{
				member_id: 3,
			},
		],
	},
	{
		id: 4,
		address: 'pers@example.com',
		last_synced_at: null,
		paused_until: null,
		last_error: null,
		holders: [],
	},
];

// The members who may hold a mailbox, as list_mailbox_holders() gives them.
const POSSIBLE_HOLDERS = [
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
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/berichten/mailboxen/',
			},
		},
		msw: [
			http.get('*/rest/v1/mailboxes', () => HttpResponse.json(MAILBOXES)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json(POSSIBLE_HOLDERS)),
			http.post('*/rest/v1/rpc/set_mailbox_holders', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: '"Berichten › Mailboxen", for the web developers: who holds each mailbox of DAC (one or more members, or nobody), when mail-sync last fetched it, and whether signing in to it fails. The holders of a mailbox are chosen in a dialog with a tick per member who may hold one.',
			},
			story: {
				inline: false,
				height: '36rem',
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
