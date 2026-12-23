// Storybook stories for MailboxesPage: "Berichten › Mailboxen" with four mailboxes, the one the answers to forms go out
// from with one holder, one with two holders and conversations in its inbox, one whose sign-in fails, and one without a
// holder that was never fetched (Default), and the page when loading fails (Failed). Mock Service Worker answers the
// mailboxes with their holders, the conversations in their inboxes, the members a mailbox can go to, and saving the
// holders ticked in the list under a mailbox's holders.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MailboxesPage from './MailboxesPage';

// A moment some days before today at a time of day, so the page writes "vandaag om 11:03" from the moment the story
// opens.
const daysAgo = (days: number, hours: number, minutes: number): string => {
	const moment = new Date();

	moment.setDate(moment.getDate() - days);
	moment.setHours(hours, minutes, 0, 0);

	return moment.toISOString();
};

// The mailboxes in order of address, as the mailboxes table gives them with their holders: fetched today, failing since
// yesterday and never fetched. mail-sync skips partners@ until paused_until, which lies far ahead so the story keeps
// showing its failed sign-in.
const MAILBOXES = [
	{
		id: 1,
		address: 'contact@dutchanimecommunity.nl',
		last_synced_at: daysAgo(0, 11, 2),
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
		last_synced_at: daysAgo(0, 11, 3),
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
		last_synced_at: daysAgo(1, 22, 14),
		paused_until: '2099-01-01T00:00:00Z',
		last_error: 'Inloggen geweigerd: het wachtwoord klopt niet.',
		holders: [
			{
				member_id: 2,
			},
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

// The conversations in the inboxes, as mail_conversations gives them with the mails that came in: two in info@, one
// of them with mail nobody read yet.
const INBOX_CONVERSATIONS = [
	{
		mailbox_id: 2,
		mail_messages: [
			{
				read_at: null,
			},
		],
	},
	{
		mailbox_id: 2,
		mail_messages: [
			{
				read_at: '2026-12-10T12:00:00Z',
			},
		],
	},
];

// The members who may hold a mailbox, as list_mailbox_holders() gives them, one with a Discord photo and the others
// with the letters of their name.
const POSSIBLE_HOLDERS = [
	{
		id: 1,
		name: 'Name Surname',
		avatar_url: null,
		rank: 'oyabun',
	},
	{
		id: 2,
		name: 'Second Member',
		avatar_url: null,
		rank: 'head_yakuza',
	},
	{
		id: 3,
		name: 'Third Member',
		avatar_url: '/media/demo-avatar.jpg',
		rank: 'yakuza',
	},
	{
		id: 4,
		name: 'Fourth Member',
		avatar_url: null,
		rank: 'yakuza',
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
			http.get('*/rest/v1/mail_conversations', () => HttpResponse.json(INBOX_CONVERSATIONS)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json(POSSIBLE_HOLDERS)),
			http.post('*/rest/v1/rpc/set_mailbox_holders', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: '"Berichten › Mailboxen", for the web developers: who holds each mailbox of DAC (one or more members, or nobody), how mail-sync last did with it and what is in its inbox, and beside them how mail-sync is doing and how it works. The holders of a mailbox are ticked in a list that opens under the box that names them, with a face and a rank per member who may hold one.',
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
