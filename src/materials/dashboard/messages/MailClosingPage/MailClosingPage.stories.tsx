// Storybook stories for MailClosingPage: "Berichten › Afsluiting" for a member who uses a closing of their own
// (Default), for a web developer, who writes DAC's closing and sees how many use their own and whose name the preview can
// show (WebDeveloper), for a member who never wrote one (WithoutOwn), and the page when loading fails (Failed). Mock
// Service Worker answers the closings, the count, the members for "Bekijk als", and saving.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MailClosingPage from './MailClosingPage';

// DAC's closing, the one for everyone, as the closings table gives it.
const EVERYONE_CLOSING = {
	member_id: null,
	body: '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
	is_used: true,
};

// The closing of member 1, the story dashboard, used for their answers.
const OWN_CLOSING = {
	member_id: 1,
	body: '<p>Liefs,<br>{name} · <em>oyabun van DAC</em><br>Discord: @namesurname<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
	is_used: true,
};

// The members who may hold a mailbox, as list_mailbox_holders() gives them to a web developer.
const PREVIEW_MEMBERS = [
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
		rank: 'yakuza',
	},
];

// Saving DAC's closing or the member's own.
const SAVE_HANDLERS = [
	http.patch('*/rest/v1/mail_closings', () => new HttpResponse(null, { status: 204 })),
	http.post('*/rest/v1/mail_closings', () => new HttpResponse(null, { status: 201 })),
];

const meta: Meta<typeof MailClosingPage> = {
	title: 'Dashboard/Messages/MailClosingPage',
	component: MailClosingPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/berichten/afsluiting/',
			},
		},
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([EVERYONE_CLOSING, OWN_CLOSING])),
			...SAVE_HANDLERS,
		],
		docs: {
			description: {
				component: '"Berichten › Afsluiting": the closing under every answer from Berichten. "Voor iedereen" is DAC\'s closing, which only a web developer changes, with the chip "Naam" for the name of who answers; under "Alleen jij" a member chooses DAC\'s closing or writes their own. The settings stand in a narrow column without cards; beside them, on a cream panel, the mail as the other person gets it: the line above which a reply is typed, the name filled in, and under the closing the picture with DAC\'s leaves and name on yellow, which is always there.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MailClosingPage>;

export const Default: Story = {};

export const WebDeveloper: Story = {
	parameters: {
		dashboard: 'web-developer',
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([EVERYONE_CLOSING, OWN_CLOSING])),
			http.post('*/rest/v1/rpc/count_own_mail_closings', () => HttpResponse.json(2)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json(PREVIEW_MEMBERS)),
			...SAVE_HANDLERS,
		],
	},
};

export const WithoutOwn: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([EVERYONE_CLOSING])),
			...SAVE_HANDLERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
