// Storybook stories for MessageAnswerField: the answer to a mail conversation with DAC's closing in grey under it
// (Default), to a form by a member who chose their own closing (OwnClosing), and without a closing when the closings did
// not load (Failed). Mock Service Worker answers the closings.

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
				component: 'The answer to an open conversation in "Berichten" while it is written: to whom and from which address it goes, its text, the closing chosen for it in grey with DAC\'s logo, and one row of tools under it: bold, italic, a link, a picture and a file, then the button of the closing (a choice under the heading "Afsluiting van dit antwoord": DAC\'s, your own, none, then "Aanpassen in deze mail" and "Naar Afsluiting") and "Versturen". A closing changed in this mail is typed in place and uses the same row. On a phone it is one round field with the picture, the file and a round send button, the closing as a button above it that opens a sheet. "Versturen" uploads the files and stores the answer; mail-sync sends it within a minute.',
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
		mailboxAddress: 'contact@example.com',
	},
};

export default meta;

type Story = StoryObj<typeof MessageAnswerField>;

export const Default: Story = {};

export const OwnClosing: Story = {
	args: {
		target: {
			kind: 'form',
			id: 31,
		},
		contactAddress: 'naam@example.com',
		mailboxAddress: 'contact@dutchanimecommunity.nl',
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
