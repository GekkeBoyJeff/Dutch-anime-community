// Storybook stories for MessageAnswerField: the answer to a mail conversation, which names the mailbox it goes out from,
// with DAC's closing once something is typed (Default), to a form by a member who chose their own closing (OwnClosing),
// and without a closing when the closings did not load (Failed). Mock Service Worker answers the closings.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MessageAnswerField from './MessageAnswerField';

// DAC's closing, as the closings table gives it.
const EVERYONE_CLOSING = {
	member_id: null,
	body: '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
	is_used: true,
};

const meta: Meta<typeof MessageAnswerField> = {
	title: 'Dashboard/Messages/MessageAnswerField',
	component: MessageAnswerField,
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
				component: 'The answer to an open conversation in "Berichten" while it is written. At rest it is one line: "Schrijf een antwoord aan …", for a mail the mailbox it goes out from, and a paperclip. Typing opens it into a box: the text, the chosen files, the closing as one grey line, and under it the paperclip and "Versturen". The text starts three lines tall and grows with what is typed, up to eight lines on a phone (less on a short screen) and a fifth of the screen\'s height on a wider screen; past that it scrolls inside the box. A click on the closing line opens the choice under the heading "Afsluiting van dit antwoord": DAC\'s, your own, none, then "Aanpassen in deze mail", which opens the closing as text in the box for this answer only, with "Terugzetten", and "Naar Afsluiting". Selected words get a bar with bold, italic and a link just above them; ⌘B and ⌘I work too. On a phone it is one round field that opens the same way, with the closing line, the paperclip and a round send button in one row; the closing line opens a sheet with the same choices. "Versturen" uploads the files and stores the answer; mail-sync sends it within a minute.',
			},
		},
	},
	args: {
		target: {
			kind: 'conversation',
			id: 12,
		},
		contactAddress: 'organisatie@example.com',
		contactName: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof MessageAnswerField>;

export const Default: Story = {
	args: {
		mailboxAddress: 'contact@example.com',
	},
};

export const OwnClosing: Story = {
	args: {
		target: {
			kind: 'form',
			id: 31,
		},
		contactAddress: 'naam@example.com',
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
