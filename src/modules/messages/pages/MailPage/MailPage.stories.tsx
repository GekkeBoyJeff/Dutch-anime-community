// Storybook stories for MailPage: "Berichten › Mail" with two mailboxes and three conversations, one of them in the
// archive, the newest open beside the list, from an address no member has (Default), one conversation opened from the
// address with ?id=, which a phone and a tablet show on its own, from the mail address of a member, with an answer the
// mail server refused (OpenedFromAddress), "Nieuwe mail" opened from the address with ?nieuw, in the place of the
// conversation, from one of the two mailboxes the member holds (NewMail), a mailbox without mail (Empty), a mailbox
// whose mail cannot be fetched, with its warning above the list (MailboxNotFetched), a member who may hold a mailbox
// but holds none yet (WithoutMailbox), and the page when loading fails (Failed).
// Mock Service Worker answers the mailboxes (and those the member holds, for "Nieuwe mail") and the conversations with
// their mails and files, who wrote the answers, the member who has a conversation's mail address, the organisations of
// the cons that the search finds, the closing in the answer field, deleting one, sending an answer or a new mail, and
// "Opnieuw versturen".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MailPage from './MailPage';

// The mailboxes the signed-in member may use, as the mailboxes table gives them.
const MAILBOXES = [
	{
		id: 1,
		address: 'contact@example.com',
		paused_until: null,
		last_synced_at: '2026-12-17T11:03:00Z',
	},
	{
		id: 2,
		address: 'partners@example.com',
		paused_until: null,
		last_synced_at: '2026-12-17T11:03:00Z',
	},
];

// The conversations, newest first, as the conversations table gives them with their mails: what came in ('in', with its
// files) and the answers of DAC ('out'). The thread names the writer of each answer; the list calls
// those by member 1, the story dashboard, "Jij", and those by member 2 by their first name.
const CONVERSATIONS = [
	{
		id: 12,
		mailbox_id: 1,
		subject: '[Cons] Standplaats op Voorbeeldcon 2027',
		contact_address: 'organisatie@example.com',
		contact_name: 'Voorbeeldcon',
		last_message_at: '2026-12-09T15:30:00Z',
		archived_at: null,
		messages: [
			{
				id: 801,
				body: 'Hallo DAC, hebben jullie volgend jaar weer interesse in een standplaats? In de bijlage staat de plattegrond met de plekken die nog vrij zijn.',
				created_at: '2026-12-09T15:30:00Z',
				sent_at: null,
				send_error: null,
				delivery_problem: null,
				delivery_note: null,
				closing: null,
				sent_by: null,
				direction: 'in',
				topic: 'cons',
				from_address: 'organisatie@example.com',
				from_name: 'Voorbeeldcon',
				to_address: 'contact@example.com',
				cc_addresses: [],
				sent_or_received_at: '2026-12-09T15:30:00Z',
				read_at: null,
				attachments: [
					{
						id: 41,
						file_name: 'plattegrond-voorbeeldcon.pdf',
						content_type: 'application/pdf',
						storage_path: null,
						content_id: null,
						size_bytes: 482000,
					},
				],
			},
		],
	},
	{
		id: 11,
		mailbox_id: 2,
		subject: 'Vraag over sponsoring',
		contact_address: 'tweede@example.com',
		contact_name: 'Second Name',
		last_message_at: '2026-12-07T10:25:00Z',
		archived_at: null,
		messages: [
			{
				id: 790,
				body: 'Wij willen graag de prijzen van jullie tekenwedstrijd sponsoren. Met wie kan ik dat bespreken?',
				created_at: '2026-12-06T14:00:00Z',
				sent_at: null,
				send_error: null,
				delivery_problem: null,
				delivery_note: null,
				closing: null,
				sent_by: null,
				direction: 'in',
				topic: null,
				from_address: 'tweede@example.com',
				from_name: 'Second Name',
				to_address: 'partners@example.com',
				cc_addresses: [],
				sent_or_received_at: '2026-12-06T14:00:00Z',
				read_at: '2026-12-06T16:00:00Z',
				attachments: [],
			},
			{
				id: 795,
				body: 'Wat leuk! Dat mag via mij. Zullen we volgende week even bellen?',
				created_at: '2026-12-07T10:20:00Z',
				sent_at: '2026-12-07T10:21:00Z',
				send_error: null,
				delivery_problem: null,
				delivery_note: null,
				closing: null,
				sent_by: 1,
				direction: 'out',
				topic: null,
				from_address: 'partners@example.com',
				from_name: null,
				to_address: 'tweede@example.com',
				cc_addresses: [],
				sent_or_received_at: '2026-12-07T10:20:00Z',
				read_at: null,
				attachments: [],
			},
			{
				id: 797,
				body: 'Zou dinsdag om 14:00 schikken?',
				created_at: '2026-12-07T10:25:00Z',
				sent_at: null,
				send_error: '550 Mailbox unavailable',
				delivery_problem: null,
				delivery_note: null,
				closing: null,
				sent_by: 1,
				direction: 'out',
				topic: null,
				from_address: 'partners@example.com',
				from_name: null,
				to_address: 'tweede@example.com',
				cc_addresses: [],
				sent_or_received_at: '2026-12-07T10:25:00Z',
				read_at: null,
				attachments: [],
			},
		],
	},
	{
		id: 9,
		mailbox_id: 1,
		subject: 'Foto\'s van de meetup',
		contact_address: 'derde@example.com',
		contact_name: null,
		last_message_at: '2026-11-24T19:00:00Z',
		archived_at: '2026-11-25T09:00:00Z',
		messages: [
			{
				id: 760,
				body: 'Mogen de foto\'s van de meetup op jullie site? Ik sta er zelf op.',
				created_at: '2026-11-24T18:00:00Z',
				sent_at: null,
				send_error: null,
				delivery_problem: null,
				delivery_note: null,
				closing: null,
				sent_by: null,
				direction: 'in',
				topic: null,
				from_address: 'derde@example.com',
				from_name: null,
				to_address: 'contact@example.com',
				cc_addresses: [],
				sent_or_received_at: '2026-11-24T18:00:00Z',
				read_at: '2026-11-24T18:30:00Z',
				attachments: [],
			},
			{
				id: 762,
				body: 'Ja, graag. We zetten ze deze week online.',
				created_at: '2026-11-24T19:00:00Z',
				sent_at: null,
				send_error: 'De mailserver weigerde het bericht.',
				delivery_problem: null,
				delivery_note: null,
				closing: null,
				sent_by: 2,
				direction: 'out',
				topic: null,
				from_address: 'contact@example.com',
				from_name: null,
				to_address: 'derde@example.com',
				cc_addresses: [],
				sent_or_received_at: '2026-11-24T19:00:00Z',
				read_at: null,
				attachments: [],
			},
		],
	},
];

// The member whose site account has the address of the second conversation, as find_message_senders() gives them; no
// member has the address of the others.
const SENDERS = [
	{
		address: 'tweede@example.com',
		member_id: 8,
		name: 'Second Name',
		handle: 'second.name',
		avatar_url: null,
		member_since: '2024-09-02T12:00:00Z',
		stand_visits: 1,
	},
];

// DAC's closing, which goes under the answers of member 1, the story dashboard, as the closings table gives it.
const MAIL_CLOSINGS = [
	{
		member_id: null,
		body: '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
		is_used: true,
	},
];

// Who wrote the answers, member 1 (the story dashboard) too, as list_answer_writers() gives them.
const ANSWER_WRITERS = [
	{
		id: 1,
		name: 'Name Surname',
	},
	{
		id: 2,
		name: 'Second Member',
	},
];

// The mailboxes the signed-in member holds, as list_own_mailboxes gives them, which "Nieuwe mail" goes from: both, one
// shared with someone else.
const OWN_MAILBOXES = [
	{
		id: 1,
		address: 'contact@example.com',
		other_holders: ['Second Name'],
	},
	{
		id: 2,
		address: 'partners@example.com',
		other_holders: [],
	},
];

// The organisations of the cons with their addresses, as list_mail_organisations gives them: Voorbeeldcon is the
// organisation of the address the first conversation is with.
const ORGANISATIONS = [
	{
		organisation: 'Voorbeeldcon',
		address: 'organisatie@example.com',
		name: 'Name Surname',
		role: 'Standhouders',
	},
	{
		organisation: 'Voorbeeldcon',
		address: 'planning@example.com',
		name: 'Planning',
		role: 'Planning',
	},
];

const meta: Meta<typeof MailPage> = {
	title: 'Dashboard/Messages/MailPage',
	component: MailPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/berichten/mail/',
			},
		},
		msw: [
			http.get('*/rest/v1/mailboxes', () => HttpResponse.json(MAILBOXES)),
			http.post('*/rest/v1/rpc/list_own_mailboxes', () => HttpResponse.json(OWN_MAILBOXES)),
			http.get('*/rest/v1/mail_conversations', () => HttpResponse.json(CONVERSATIONS)),
			http.post('*/rest/v1/rpc/list_answer_writers', () => HttpResponse.json(ANSWER_WRITERS)),
			http.post('*/rest/v1/rpc/find_message_senders', () => HttpResponse.json(SENDERS)),
			http.post('*/rest/v1/rpc/list_mail_organisations', () => HttpResponse.json(ORGANISATIONS)),
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json(MAIL_CLOSINGS)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
			http.delete('*/rest/v1/mail_conversations', () => new HttpResponse(null, { status: 204 })),
			http.post('*/rest/v1/rpc/reply_to_message', () => new HttpResponse(null, { status: 204 })),
			http.post('*/rest/v1/rpc/send_new_mail', () => HttpResponse.json(11)),
			http.post('*/rest/v1/rpc/resend_answer', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: '"Berichten › Mail": the mailboxes of DAC as chats, one per conversation, with a choice of mailbox for whoever may use more than one, views per topic and an archive, and the open conversation beside the list with its files and the field to answer. The name of who it is with is a button that shows who it is, found by their mail address: a member with their Discord name, since when they are a member, how often they came by the stand and "Bekijk in Leden", or only the address when no member has it. "Archiveren" beside its head (in the ⋯ menu on a phone) puts it in the archive, with "Ongedaan maken" in the toast; its ⋯ menu deletes a conversation after a confirmation; an answer the mail server refused has "Opnieuw versturen".',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MailPage>;

export const Default: Story = {};

export const OpenedFromAddress: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '11' },
			},
		},
	},
};

export const NewMail: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { nieuw: '' },
			},
		},
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/mailboxes', () => HttpResponse.json([MAILBOXES[0]])),
			http.post('*/rest/v1/rpc/list_own_mailboxes', () => HttpResponse.json([OWN_MAILBOXES[0]])),
			http.get('*/rest/v1/mail_conversations', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/list_mail_organisations', () => HttpResponse.json([])),
		],
	},
};

export const MailboxNotFetched: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/mailboxes', () => HttpResponse.json([
				MAILBOXES[0],
				{
					...MAILBOXES[1],
					paused_until: '2099-01-01T00:00:00Z',
					last_synced_at: '2026-12-16T22:14:00Z',
				},
			])),
			http.post('*/rest/v1/rpc/list_own_mailboxes', () => HttpResponse.json(OWN_MAILBOXES)),
			http.get('*/rest/v1/mail_conversations', () => HttpResponse.json(CONVERSATIONS)),
			http.post('*/rest/v1/rpc/list_answer_writers', () => HttpResponse.json(ANSWER_WRITERS)),
			http.post('*/rest/v1/rpc/find_message_senders', () => HttpResponse.json(SENDERS)),
			http.post('*/rest/v1/rpc/list_mail_organisations', () => HttpResponse.json(ORGANISATIONS)),
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json(MAIL_CLOSINGS)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
		],
	},
};

export const WithoutMailbox: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/mailboxes', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/list_own_mailboxes', () => HttpResponse.json([])),
			http.get('*/rest/v1/mail_conversations', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/list_mail_organisations', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
