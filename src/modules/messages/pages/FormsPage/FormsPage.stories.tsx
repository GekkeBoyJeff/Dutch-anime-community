// Storybook stories for FormsPage: "Berichten › Formulieren" with four forms, one of them in the archive, the newest
// open beside the list, sent from the mail address of a member (Default); one form opened from the address with ?id=,
// which a phone and a tablet show on its own, from an address no member has, with an answer the mail server refused
// and what the sender wrote back by mail with a file (OpenedFromAddress); without any form (Empty); and the page when
// loading fails (Failed). The forms show each way a form can stand on the site now: as it was, moved, changed and gone.
// Mock Service Worker answers the forms with their conversations and who wrote the answers, the live pages with their
// contact forms, the member who has a form's mail address, the closing in the answer field, sending an answer, and
// "Opnieuw versturen".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import FormsPage from './FormsPage';

// The forms, newest first, as the table of forms gives them with the conversation of each: the answers DAC wrote ('out')
// and what the sender wrote back by mail ('in', with its files). Each answer shows the name of who wrote it,
// member 1 (the story dashboard) or member 2.
const FORMS = [
	{
		id: 31,
		created_at: '2026-12-10T11:40:00Z',
		topic: 'help_mee',
		form_name: 'Help mee',
		page: '/help-mee/',
		name: 'Name Surname',
		email: 'naam@example.com',
		discord_handle: 'name.surname',
		subject: 'Helpen bij de stand',
		message: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
		fields: [
			{
				label: 'Leeftijd',
				value: '19',
			},
			{
				label: 'Welke dagen',
				value: 'Zaterdag',
			},
		],
		read_at: null,
		archived_at: null,
		conversation: null,
	},
	{
		id: 30,
		created_at: '2026-12-08T09:50:00Z',
		topic: 'partners',
		form_name: 'Samenwerken',
		page: '/partners/',
		name: 'Second Name',
		email: 'tweede@example.com',
		discord_handle: 'second.name',
		subject: 'Samenwerking voor een meetup',
		message: 'Wij organiseren in maart een anime-avond en zoeken een community om mee samen te werken.',
		fields: [
			{
				label: 'Organisatie',
				value: 'Voorbeeld Events',
			},
		],
		read_at: null,
		archived_at: null,
		conversation: {
			mails: [
				{
					id: 501,
					body: 'Leuk! Wat voor avond hebben jullie in gedachten, en waar?',
					created_at: '2026-12-08T10:05:00Z',
					sent_at: '2026-12-08T10:06:00Z',
					send_error: null,
					delivery_problem: null,
					delivery_note: null,
					closing: null,
					sent_by: 1,
					direction: 'out',
					from_address: 'contact@example.com',
					from_name: null,
					to_address: 'tweede@example.com',
					cc_addresses: [],
					sent_or_received_at: '2026-12-08T10:05:00Z',
					attachments: [],
				},
				{
					id: 506,
					body: 'Zaterdag 13 maart past ons. Zullen we volgende week even bellen?',
					created_at: '2026-12-09T14:31:00Z',
					sent_at: null,
					send_error: '550 Mailbox unavailable',
					delivery_problem: null,
					delivery_note: null,
					closing: null,
					sent_by: 1,
					direction: 'out',
					from_address: 'contact@example.com',
					from_name: null,
					to_address: 'tweede@example.com',
					cc_addresses: [],
					sent_or_received_at: '2026-12-09T14:31:00Z',
					attachments: [],
				},
				{
					id: 512,
					body: 'Vrijdagen en zaterdagen in maart. We dachten aan een quizavond met hapjes. Hierbij de plattegrond van de zaal.',
					created_at: '2026-12-10T10:12:30Z',
					sent_at: null,
					send_error: null,
					delivery_problem: null,
					delivery_note: null,
					closing: null,
					sent_by: null,
					direction: 'in',
					from_address: 'tweede@example.com',
					from_name: 'Second Name',
					to_address: 'contact@example.com',
					cc_addresses: [],
					sent_or_received_at: '2026-12-10T10:12:00Z',
					attachments: [
						{
							id: 61,
							file_name: 'plattegrond-zaal.pdf',
							content_type: 'application/pdf',
							storage_path: null,
							content_id: null,
							size_bytes: 240000,
						},
					],
				},
			],
		},
	},
	{
		id: 29,
		created_at: '2026-12-05T20:10:00Z',
		topic: 'pers',
		form_name: 'Pers',
		page: '/pers/',
		name: 'Third Name',
		email: 'derde@example.com',
		discord_handle: null,
		subject: 'Interview voor de schoolkrant',
		message: 'Mag ik iemand van DAC interviewen over cosplay voor onze schoolkrant?',
		fields: [],
		read_at: '2026-12-06T08:30:00Z',
		archived_at: null,
		conversation: {
			mails: [
				{
					id: 498,
					body: 'Natuurlijk. Schikt een gesprek via Discord volgende week?',
					created_at: '2026-12-06T08:45:00Z',
					sent_at: null,
					send_error: null,
					delivery_problem: null,
					delivery_note: null,
					closing: null,
					sent_by: 2,
					direction: 'out',
					from_address: 'contact@example.com',
					from_name: null,
					to_address: 'derde@example.com',
					cc_addresses: [],
					sent_or_received_at: '2026-12-06T08:45:00Z',
					attachments: [],
				},
			],
		},
	},
	{
		id: 27,
		created_at: '2026-11-18T16:00:00Z',
		topic: 'contact',
		form_name: 'Contact',
		page: '/contact/',
		name: 'Fourth Name',
		email: 'vierde@example.com',
		discord_handle: null,
		subject: 'Vraag over lid worden',
		message: 'Moet ik lid zijn van de Discord om naar een meetup te komen?',
		fields: [
			{
				label: 'Waar ken je ons van?',
				value: 'Een con',
			},
		],
		read_at: '2026-11-18T18:00:00Z',
		archived_at: '2026-11-19T09:00:00Z',
		conversation: {
			mails: [
				{
					id: 470,
					body: 'Nee hoor, iedereen is welkom. In de Discord hoor je wel als eerste wanneer de volgende is.',
					created_at: '2026-11-18T18:05:00Z',
					sent_at: '2026-11-18T18:06:00Z',
					send_error: null,
					delivery_problem: null,
					delivery_note: null,
					closing: null,
					sent_by: 2,
					direction: 'out',
					from_address: 'contact@example.com',
					from_name: null,
					to_address: 'vierde@example.com',
					cc_addresses: [],
					sent_or_received_at: '2026-11-18T18:05:00Z',
					attachments: [],
				},
			],
		},
	},
];

// The live pages with a contact form, as the pages table gives them with their live version: Help mee as the form of
// the first form was, Samenwerken now on /samenwerken where the second form was sent from /partners, and Contact with
// other questions than the fourth form saw. The form Pers of the third form is on no page any more.
const SITE_PAGES = [
	{
		path: '/help-mee',
		live_version: {
			blocks: [
				{
					id: 'a',
					block: 'ContactForm',
					props: {
						form: {
							name: 'Help mee',
							fields: [
								{
									kind: 'text',
									name: 'name',
									label: 'Naam',
								},
								{
									kind: 'text',
									name: 'age',
									label: 'Leeftijd',
								},
								{
									kind: 'text',
									name: 'days',
									label: 'Welke dagen',
								},
							],
						},
					},
				},
			],
		},
	},
	{
		path: '/samenwerken',
		live_version: {
			blocks: [
				{
					id: 'b',
					block: 'ContactForm',
					props: {
						form: {
							name: 'Samenwerken',
							fields: [
								{
									kind: 'text',
									name: 'organisation',
									label: 'Organisatie',
								},
							],
						},
					},
				},
			],
		},
	},
	{
		path: '/contact',
		live_version: {
			blocks: [
				{
					id: 'c',
					block: 'ContactForm',
					props: {
						form: {
							name: 'Contact',
							fields: [
								{
									kind: 'select',
									name: 'topic',
									label: 'Waar gaat het over?',
								},
							],
						},
					},
				},
			],
		},
	},
];

// The member whose site account has the mail address of the newest form, as find_message_senders() gives them; no
// member has the address of the other forms.
const SENDERS = [
	{
		address: 'naam@example.com',
		member_id: 7,
		name: 'Name Surname',
		handle: 'name.surname',
		avatar_url: null,
		member_since: '2025-03-14T18:00:00Z',
		stand_visits: 4,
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

const meta: Meta<typeof FormsPage> = {
	title: 'Dashboard/Messages/FormsPage',
	component: FormsPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/berichten/',
			},
		},
		msw: [
			http.get('*/rest/v1/form_messages', () => HttpResponse.json(FORMS)),
			http.get('*/rest/v1/pages', () => HttpResponse.json(SITE_PAGES)),
			http.post('*/rest/v1/rpc/find_message_senders', () => HttpResponse.json(SENDERS)),
			http.post('*/rest/v1/rpc/list_answer_writers', () => HttpResponse.json(ANSWER_WRITERS)),
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json(MAIL_CLOSINGS)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/reply_to_message', () => new HttpResponse(null, { status: 204 })),
			http.post('*/rest/v1/rpc/resend_answer', () => new HttpResponse(null, { status: 204 })),
		],
		docs: {
			description: {
				component: '"Berichten › Formulieren": what visitors sent through the contact forms of the site, as an inbox with a Filter by form (with where each form stands) and by answered or not, an archive, and the open form beside the list: a card of its questions, with a notice when the form moved, changed or left the site, then the answers and the field to answer. The sender\'s name is a button that shows who it is, found by their mail address: a member with their Discord name, since when they are a member, how often they came by the stand and "Bekijk in Leden", or only the address when no member has it. What the sender writes back by mail joins the chat with its files and puts the form on top of the list, unread. "Archiveren" beside its head (in the ⋯ menu on a phone) puts it in the archive, with "Ongedaan maken" in the toast; an answer the mail server refused has "Opnieuw versturen".',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof FormsPage>;

export const Default: Story = {};

export const OpenedFromAddress: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '30' },
			},
		},
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/form_messages', () => HttpResponse.json([])),
			http.get('*/rest/v1/pages', () => HttpResponse.json(SITE_PAGES)),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
