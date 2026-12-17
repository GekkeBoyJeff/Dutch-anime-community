// Storybook stories for MessageComposer: the answer to a mail conversation, which names the mailbox it goes out from,
// with DAC's closing once something is typed (Default), to a form by a member who chose their own closing (OwnClosing),
// without a closing when the closings did not load (Failed), and a new mail from one of the two mailboxes the member holds,
// with Van, Aan, Onderwerp and its cross (NewMail). Mock Service Worker answers the closings.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import MessageComposer from './MessageComposer';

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
		],
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
			description: {
				component: 'A mail of DAC while it is written. As the answer to an open conversation in "Berichten" it is one line at rest: "Schrijf een antwoord aan …", for a mail the mailbox it goes out from, and a paperclip. Typing opens it into a box: the row Aan with who the conversation is with, Cc and Bcc on its right to add their rows (typing in them finds the organisations of the cons and who wrote), the text, the chosen files, the closing as one grey line, and under it the paperclip and "Versturen". The text starts three lines tall and grows with what is typed, up to eight lines on a phone (less on a short screen) and a fifth of the screen\'s height on a wider screen; past that it scrolls inside the box. A click on the closing line opens the choice under the heading "Afsluiting van deze mail": DAC\'s, your own, none, then "Aanpassen in deze mail", which opens the closing as text in the box for this answer only, with "Terugzetten", and "Naar Afsluiting". Selected words get a bar with bold, italic and a link just above them; ⌘B and ⌘I work too. On a phone it is one round field that opens the same way, with the closing line, the paperclip and a round send button in one row; the closing line opens a sheet with the same choices. "Versturen" uploads the files and stores the answer; mail-sync sends it at once. As "Nieuwe mail" it is that box from the start, with its heading and a cross, the row Van (with more than one mailbox the choice "Versturen vanaf", with who holds each), Onderwerp, and a bin; the cross and the bin ask first when something is written.',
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
		onSend: fn(() => Promise.resolve()),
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
		onClose: fn(),
	},
};
