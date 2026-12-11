// Storybook stories for WarnDialog: a warn for a member who already has a yellow one, about one of their tickets or a
// message in Discord, with the line that two yellows become a red (Default), and the dialog from a dossier opened from a
// ticket, where the warn is about that ticket without a choice (FromTicket).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { DossierMember, DossierTicket } from '@/data/members/dossier';

import WarnDialog from './WarnDialog';

const MEMBER: DossierMember = {
	id: 3,
	discordId: '300000000000000003',
	name: 'Third Member',
	handle: '@thirdmember',
	rank: 'member',
	isInServer: true,
	memberSince: new Date('2023-01-20T12:00:00Z'),
	lastSeenAt: '2026-12-09T20:15:00Z',
};

const TICKETS: DossierTicket[] = [
	{
		id: 412,
		number: 'ticket-0412',
		subject: 'Spoilers in #anime-talk',
		closedAt: '2026-11-10T21:40:00Z',
		closedByName: 'Name Surname',
		people: [
			{ name: 'Name Surname' },
			{ name: 'Third Member' },
			{ name: 'Fourth Member' },
		],
		messageCount: 6,
	},
	{
		id: 388,
		number: 'ticket-0388',
		subject: 'Vraag over de meetup in Utrecht',
		closedAt: '2026-09-18T14:05:00Z',
		closedByName: 'Second Member',
		people: [
			{ name: 'Second Member' },
			{ name: 'Third Member' },
		],
		messageCount: 4,
	},
];

const meta: Meta<typeof WarnDialog> = {
	title: 'Dashboard/Members/WarnDialog',
	component: WarnDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Warn geven, from a dossier: yellow or red, the reason, and what it is about (one of the member\'s tickets or a pasted Discord link). It says ahead when two yellows become a red, and when a second red is a reason to ban.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		member: MEMBER,
		standing: {
			yellow: 1,
			red: 0,
			isBanned: false,
		},
		tickets: TICKETS,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof WarnDialog>;

export const Default: Story = {};

export const FromTicket: Story = {
	args: {
		fixedTicket: TICKETS[0],
	},
};
