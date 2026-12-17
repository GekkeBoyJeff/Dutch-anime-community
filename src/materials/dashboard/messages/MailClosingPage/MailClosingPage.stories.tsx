// Storybook stories for MailClosingPage: "Berichten › Afsluiting" for the Oyabun, who uses a closing of their own and
// reads DAC's with "Bekijk als" (Default), for a web developer, who writes DAC's closing and sees who uses their own
// (WebDeveloper), for the Oyabun who never wrote one (WithoutOwn), and the page when loading fails (Failed). Mock
// Service Worker answers the closings, who uses their own, the members for "Bekijk als", and saving.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import MailClosingPage from './MailClosingPage';

// DAC's closing, the one for everyone, as the closings table gives it.
const EVERYONE_CLOSING = {
	member_id: null,
	body: '<p>Groetjes,<br><strong>{name}</strong><br>Dutch Anime Community</p>',
	is_used: true,
};

// The closing of member 1, the story dashboard, used for their answers.
const OWN_CLOSING = {
	member_id: 1,
	body: '<p>Liefs,<br><strong>{name}</strong> · oyabun van DAC<br>Discord: <a href="https://discord.com/users/namesurname">@namesurname</a></p>',
	is_used: true,
};

// The members who may hold a mailbox, as list_mailbox_holders() gives them to a web developer and the Oyabun.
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
		avatar_url: '/media/demo-avatar.jpg',
		rank: 'yakuza',
	},
];

// The members whose answers get their own closing, as list_own_mail_closing_members() gives them to a web developer.
const OWN_CLOSING_MEMBERS = [
	{
		id: 1,
		name: 'Name Surname',
		avatar_url: null,
	},
	{
		id: 2,
		name: 'Second Member',
		avatar_url: '/media/demo-avatar.jpg',
	},
];

// The members for "Bekijk als", which the Oyabun and a web developer get.
const PREVIEW_MEMBER_HANDLER = http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json(PREVIEW_MEMBERS));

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
			PREVIEW_MEMBER_HANDLER,
			...SAVE_HANDLERS,
		],
		docs: {
			description: {
				component: '"Berichten › Afsluiting": the closing under every answer from Berichten. "Voor iedereen" is DAC\'s closing, which only a web developer changes, with the chip "Naam" for the name of who answers; under "Alleen jij" a member chooses DAC\'s closing or writes their own. The settings stand in a narrow column without cards; beside them, on a cream panel, the mail as Lisa gets it: the name filled in, and under the closing the picture with DAC\'s leaves and name on yellow, which is always there.',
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
			http.post('*/rest/v1/rpc/list_own_mail_closing_members', () => HttpResponse.json(OWN_CLOSING_MEMBERS)),
			PREVIEW_MEMBER_HANDLER,
			...SAVE_HANDLERS,
		],
	},
};

export const WithoutOwn: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json([EVERYONE_CLOSING])),
			PREVIEW_MEMBER_HANDLER,
			...SAVE_HANDLERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
