// Storybook stories for MessageConversation: an open mail conversation whose newest mail came in, open with the address
// it came in at and its copy, after a mail from Outlook with a file and answers that went out (one by someone else in the
// team), were delayed or not delivered with the server's words, and wait for mail-sync with their closing, all open,
// from an address no member has, which is then only text (Default); the same conversation with a newest answer the mail
// server refused, open with its closing, why, and "Opnieuw versturen" (NotSent); and an open form of the site, sent
// from the address of a member, whom a click on it shows, as a card of its questions with the message last, the notice
// that the form moved since, and "Beantwoord" beside the head (Form). Mock Service Worker answers the closing that the
// answer field shows once something is typed. The pictures of a mail are MailHtml's stories.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import MessageConversation from './MessageConversation';

// DAC's closing, which goes under the answers of member 1, the story dashboard, as the closings table gives it.
const MAIL_CLOSINGS = [
	{
		member_id: null,
		body: '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
		is_used: true,
	},
];

// The mail that came in, as mail-sync stores it from Outlook: Word's paragraphs, then the signature in a table, with a
// line in the colour of the con beside the name.
const OUTLOOK_MAIL = '<div class="WordSection1"><p class="MsoNormal">Hallo DAC,</p><p class="MsoNormal">\u00a0</p><p class="MsoNormal">Hebben jullie volgend jaar weer interesse in een standplaats? In de bijlage staat de plattegrond met de plekken die nog vrij zijn.</p><p class="MsoNormal">\u00a0</p><p class="MsoNormal">Met vriendelijke groet,</p><p class="MsoNormal">\u00a0</p><table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr><td width="320" valign="top" style="width:240.0pt;border:none;border-left:solid #E30613 1.5pt;padding:0cm 5.4pt 0cm 8.0pt"><p class="MsoNormal"><b><span style="font-size:10.0pt;font-family:&quot;Arial&quot;,sans-serif;color:#1F3864">Name Surname</span></b></p><p class="MsoNormal"><span style="font-size:9.0pt;font-family:&quot;Arial&quot;,sans-serif;color:#595959">Standhouders &amp; partners</span></p><p class="MsoNormal"><span style="font-size:9.0pt;font-family:&quot;Arial&quot;,sans-serif"><a href="https://www.example.org/" target="_blank" rel="noopener noreferrer"><span style="color:#0563C1">www.example.org</span></a></span></p></td></tr></table></div>';

const meta: Meta<typeof MessageConversation> = {
	title: 'Dashboard/Messages/MessageConversation',
	component: MessageConversation,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json(MAIL_CLOSINGS)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
		],
		docs: {
			description: {
				component: 'An open conversation in "Berichten": its subject and the address it is with, the button to archive it and a ⋯ menu. When a member has the address, it is a button that shows who it is under it (on a phone in a sheet): their face, Discord name, since when they are a member, how often they came by the stand and "Bekijk in Leden"; anyone else\'s address is only text. Its mails follow, oldest first, all open, from the top of the chat: what they sent on the left in white with a light face, what DAC sent on the right in yellow with the dark face of who in the team wrote it, where it went, how far sending got and when, its text, its closing in grey and its files, and why it did not get through with "Opnieuw versturen" for one the mail server refused. The field to answer at the bottom sends the answer itself. Below the desktop width the way back to the list, the button (on a phone its icon alone) and the ⋯ menu stand in a row above the head, and a form\'s tag under the address.',
			},
		},
	},
	args: {
		back: {
			value: 'Mail',
			url: '/dashboard/berichten/mail/',
		},
		title: 'Standplaats op Voorbeeldcon 2027',
		contactName: 'Voorbeeldcon',
		contactAddress: 'organisatie@example.com',
		action: {
			value: 'Archiveren',
			icon: 'archive',
			variant: 'outline',
			onClick: fn(),
		},
		menuLabel: 'Meer acties voor [Cons] Standplaats op Voorbeeldcon 2027',
		menuItems: [
			{
				label: 'Markeren als ongelezen',
				description: 'Komt weer vet in de lijst',
				icon: 'mail-unread',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				description: 'Voor spam, of als iemand erom vraagt',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
		items: [
			{
				key: 'mail-801',
				author: 'Voorbeeldcon',
				at: '2026-12-08T15:30:00Z',
				to: 'contact@example.com',
				text: 'Hallo DAC, hebben jullie volgend jaar weer interesse in een standplaats? In de bijlage staat de plattegrond met de plekken die nog vrij zijn.',
				mailHtml: {
					mailId: 801,
					html: OUTLOOK_MAIL,
					pictures: [],
				},
				state: 'received',
				attachments: [
					{
						id: 41,
						file_name: 'plattegrond-voorbeeldcon.pdf',
						content_type: 'application/pdf',
						size_bytes: 482000,
						storage_path: null,
						content_id: null,
					},
				],
			},
			{
				key: 'answer-502',
				answerId: 502,
				from: 'contact@',
				to: 'organisatie@example.com',
				author: 'Second Member',
				at: '2026-12-08T17:05:00Z',
				text: 'Zeker! Wij denken aan plek B12, bij de ingang van de tweede hal.',
				state: 'sent',
			},
			{
				key: 'answer-505',
				answerId: 505,
				from: 'contact@',
				to: 'organisatie@example.com',
				author: 'Second Member',
				at: '2026-12-08T17:40:00Z',
				text: 'Hebben jullie de plattegrond met plek B12 ook als groter bestand?',
				state: 'delayed',
				stateReason: '421 4.7.2 Try again later',
			},
			{
				key: 'answer-506',
				answerId: 506,
				from: 'contact@',
				to: 'organisatie@example.com',
				author: 'Name Surname',
				at: '2026-12-08T18:15:00Z',
				text: 'Wie kunnen we bellen over de opbouw op vrijdag?',
				state: 'undelivered',
				stateReason: '550 5.1.1 <organisatie@example.com>: Recipient address rejected: User unknown',
			},
			{
				key: 'answer-504',
				answerId: 504,
				from: 'contact@',
				to: 'organisatie@example.com',
				author: 'Name Surname',
				at: '2026-12-09T09:20:00Z',
				text: 'Kunnen we ook een stroompunt krijgen voor de tekenwedstrijd? De opstelling staat in de bijlage.',
				html: 'Kunnen we ook een <strong>stroompunt</strong> krijgen voor de tekenwedstrijd? De opstelling staat in de bijlage.',
				closing: '<p>Groetjes,<br>Name Surname<br>Dutch Anime Community</p>',
				state: 'waiting',
				attachments: [
					{
						id: 42,
						file_name: 'opstelling-tekenwedstrijd.pdf',
						content_type: 'application/pdf',
						size_bytes: 96000,
						storage_path: '1/4f0c2a6e-8d1b-4b7e-9a51-2f6c0d3e7a10.pdf',
						content_id: null,
					},
				],
			},
			{
				key: 'mail-802',
				author: 'Voorbeeldcon',
				at: '2026-12-09T10:02:00Z',
				to: 'contact@example.com',
				cc: ['planning@example.com'],
				text: 'Ja, een stroompunt kan. Op vrijdag vanaf 14:00 kunnen jullie opbouwen; meld je bij de ingang van de tweede hal.',
				state: 'received',
			},
		],
		target: {
			kind: 'conversation',
			id: 12,
		},
	},
};

export default meta;

type Story = StoryObj<typeof MessageConversation>;

export const Default: Story = {
	args: {
		mailboxAddress: 'contact@example.com',
	},
};

export const NotSent: Story = {
	args: {
		mailboxAddress: 'contact@example.com',
		items: [
			...(meta.args?.items ?? []),
			{
				key: 'answer-503',
				answerId: 503,
				author: 'Name Surname',
				at: '2026-12-09T10:20:00Z',
				from: 'contact@',
				to: 'organisatie@example.com',
				text: 'Top, dank je! Mag de auto bij de ingang blijven staan tot we klaar zijn met opbouwen?',
				closing: '<p>Groetjes,<br>Name Surname<br>Dutch Anime Community</p>',
				state: 'failed',
			},
		],
	},
};

export const Form: Story = {
	args: {
		title: 'Helpen bij de stand',
		tag: {
			value: 'Beantwoord',
			icon: 'check',
			tone: 'good',
		},
		contactName: 'Name Surname',
		contactAddress: 'naam@example.com',
		member: {
			name: 'Name Surname',
			url: '/dashboard/leden/lid/?id=7',
			handle: 'name.surname',
			memberSince: '2025-03-14T18:00:00Z',
			standVisits: 4,
		},
		action: {
			value: 'Terug naar de inbox',
			icon: 'arrow-left',
			variant: 'outline',
			onClick: fn(),
		},
		menuLabel: 'Meer acties voor het bericht van Name Surname',
		menuItems: [
			{
				label: 'Markeren als ongelezen',
				description: 'Komt weer vet in de lijst',
				icon: 'mail-unread',
				onClick: fn(),
			},
			{
				label: 'Verwijderen',
				description: 'Voor spam, of als iemand erom vraagt',
				icon: 'trash',
				isDanger: true,
				onClick: fn(),
			},
		],
		items: [
			{
				key: 'form',
				author: 'Name Surname',
				at: '2026-12-10T11:40:00Z',
				text: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
				state: 'received',
				form: {
					name: 'Help mee',
					page: '/partners',
					notice: {
						text: 'Dit formulier staat nu op /help-mee. Name vulde het in op /partners.',
						action: {
							value: 'Naar /help-mee',
							url: '/help-mee/',
						},
					},
					facts: [
						{
							label: 'Naam',
							value: 'Name Surname',
						},
						{
							label: 'Discord',
							value: '@name.surname',
						},
						{
							label: 'Leeftijd',
							value: '19',
						},
						{
							label: 'Welke dagen',
							value: 'Zaterdag',
						},
						{
							label: 'Bericht',
							value: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
						},
					],
				},
			},
			{
				key: 'answer-510',
				answerId: 510,
				from: 'contact@',
				to: 'naam@example.com',
				author: 'Name Surname',
				at: '2026-12-10T13:02:00Z',
				text: 'Wat leuk! We zetten je op zaterdag in het rooster en sturen je de tijden.',
				state: 'sent',
			},
		],
		target: {
			kind: 'form',
			id: 31,
		},
	},
};
