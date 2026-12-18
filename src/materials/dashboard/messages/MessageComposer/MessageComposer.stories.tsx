// Storybook stories for MessageComposer: the answer to a mail conversation, which names the mailbox it goes out from,
// with DAC's closing once it has the focus (Default), to a form by a member who chose their own closing (OwnClosing),
// without a closing when the closings did not load (Failed), and a new mail from one of the two mailboxes the member holds,
// with Van, Aan, Onderwerp and its cross (NewMail). Mock Service Worker answers the closings, and stores the files, an
// answer and a new mail on "Versturen".

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import MessageComposer from './MessageComposer';

// What "Versturen" sends: the files into their bucket, then the answer or the new mail, which returns its conversation.
const SEND = [
	http.post('*/storage/v1/object/mail-answer-files/*', () => HttpResponse.json({ Key: 'mail-answer-files/1/file' })),
	http.post('*/rest/v1/rpc/reply_to_message', () => new HttpResponse(null, { status: 204 })),
	http.post('*/rest/v1/rpc/send_new_mail', () => HttpResponse.json(1)),
];

// DAC's closing, as the closings table gives it.
const EVERYONE_CLOSING = {
	member_id: null,
	body: '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
	is_used: true,
};

const meta: Meta<typeof MessageComposer> = {
	title: 'Dashboard/Messages/MessageComposer',
	component: MessageComposer,
	parameters: {
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([EVERYONE_CLOSING])),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
			...SEND,
		],
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
			description: {
				component: 'A mail of DAC while it is written. As the answer to an open conversation in "Berichten" it is a rounded line at rest: "Antwoord aan …", from the tablet up the mailbox it goes from in short ("vanaf info@"), and a paperclip. The focus anywhere in it opens it into a box with a dark outline, which stays open until the mail is sent: the row Aan with who the conversation is with (Cc and Bcc on its right add their rows; on a phone they are always rows, an empty one saying "Toevoegen"), the text, the closing as one grey line, the chosen files as tiles with a cross, and the bottom row with bold, italic and a link, the paperclip, the mailbox it goes from and "Versturen". A click on the closing line opens the choice under the heading "Afsluiting van deze mail": DAC\'s, your own, none, each with what it says, then "Aanpassen in deze mail", which opens the closing as text in a soft box for this mail only, with "Terugzetten", and "Naar Afsluiting"; on a phone it is a sheet. The text grows with what is typed, up to eight lines on a phone and a fifth of the screen\'s height on a wider screen; past that it scrolls inside the box. ⌘B and ⌘I work too. On a phone the bottom row holds the paperclip, the mailbox in short and a round send button, and bold, italic and a link stand on the keyboard. "Versturen" uploads the files and stores the answer; mail-sync sends it at once. As "Nieuwe mail" it is that box from the start, with its heading and a cross, the row Van (with more than one mailbox the choice "Versturen vanaf", with who holds each), Onderwerp, and a bin; on a phone "Versturen" stands at the top right. The cross and the bin ask first when something is written.',
			},
		},
	},
	args: {
		to: [
			{
				address: 'organisatie@example.com',
				name: 'Name Surname',
			},
		],
		addressSections: [
			{
				heading: 'Voorbeeldcon',
				icon: 'building',
				items: [
					{
						address: 'organisatie@example.com',
						name: 'Name Surname',
					},
					{
						address: 'planning@example.com',
						name: 'Planning',
					},
				],
			},
		],
		target: {
			kind: 'conversation',
			id: 1,
		},
	},
};

export default meta;

type Story = StoryObj<typeof MessageComposer>;

export const Default: Story = {
	args: {
		mailboxAddress: 'contact@example.com',
	},
};

export const OwnClosing: Story = {
	args: {
		to: [{ address: 'naam@example.com' }],
		target: {
			kind: 'form',
			id: 1,
		},
	},
	parameters: {
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([
				EVERYONE_CLOSING,
				{
					member_id: 1,
					body: '<p>Liefs,<br>{name}<br><em>Dutch Anime Community</em></p>',
					is_used: true,
				},
			])),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
			...SEND,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};

export const NewMail: Story = {
	args: {
		variant: 'new',
		to: [],
		mailboxes: [
			{
				id: 1,
				address: 'contact@example.com',
				otherHolders: ['Second Name'],
			},
			{
				id: 2,
				address: 'info@example.com',
				otherHolders: [],
			},
		],
		target: undefined,
		onSent: fn(),
		onClose: fn(),
	},
};
