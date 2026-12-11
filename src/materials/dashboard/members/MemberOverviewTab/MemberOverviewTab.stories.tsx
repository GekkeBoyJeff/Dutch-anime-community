// Storybook stories for MemberOverviewTab: the tab "Overzicht" of a member with a yellow warn that counts, a revoked red
// one, a lifted ban, a note, a link and two tickets (Default), and of the same member with a ban that stands, which
// shows first (Banned).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { Dossier } from '@/data/members/dossier';

import MemberOverviewTab from './MemberOverviewTab';

const DOSSIER: Dossier = {
	member: {
		id: 3,
		discordId: '300000000000000003',
		name: 'Third Member',
		handle: '@thirdmember',
		rank: 'member',
		isInServer: true,
		memberSince: new Date('2023-01-20T12:00:00Z'),
		lastSeenAt: '2026-12-09T20:15:00Z',
	},
	standing: {
		yellow: 1,
		red: 0,
		isBanned: false,
	},
	warns: [
		{
			id: 12,
			colour: 'yellow',
			reason: 'Spoilers zonder spoilertag',
			createdAt: '2026-11-10T21:45:00Z',
			countsUntil: '2099-01-01T00:00:00Z',
			isCombined: false,
			mergedInto: null,
			revokedAt: null,
			revokeReason: null,
			isCounting: true,
			givenBy: 'Name Surname',
			ticketNumber: 'ticket-0412',
		},
		{
			id: 7,
			colour: 'red',
			reason: 'Schelden in #algemeen',
			createdAt: '2026-04-03T19:20:00Z',
			countsUntil: '2099-01-01T00:00:00Z',
			isCombined: false,
			mergedInto: null,
			revokedAt: '2026-04-04T10:00:00Z',
			revokeReason: 'Het was een ander lid',
			isCounting: false,
			givenBy: 'Second',
		},
	],
	bans: [
		{
			id: 2,
			reason: 'Spam in meerdere kanalen',
			createdAt: '2026-02-14T16:00:00Z',
			liftedAt: '2026-03-01T12:00:00Z',
			isAlsoInDiscord: true,
			bannedBy: 'Name Surname',
		},
	],
	notes: [
		{
			id: 21,
			body: 'Reageert goed op een DM. Eerst rustig aanspreken voordat er een warn komt.',
			createdAt: '2026-11-12T10:30:00Z',
			writtenBy: 'Second',
			writerId: 2,
		},
	],
	archivedNotes: [],
	links: [
		{
			id: 5,
			other: {
				id: 4,
				name: 'Fourth Member',
				handle: '@fourthmember',
				isInServer: false,
			},
			kind: 'fight',
			note: 'Ruzie over spoilers in #anime-talk. Niet samen in een voice-kanaal zetten.',
			createdAt: '2026-11-10T22:00:00Z',
			addedBy: 'Name Surname',
			ticketNumber: 'ticket-0412',
		},
	],
	tickets: [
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
	],
};

const STANDING_BAN = {
	id: 4,
	reason: 'Opnieuw spam in meerdere kanalen',
	createdAt: '2026-12-01T19:00:00Z',
	liftedAt: null,
	isAlsoInDiscord: true,
	bannedBy: 'Name Surname',
	ticketNumber: 'ticket-0412',
};

const meta: Meta<typeof MemberOverviewTab> = {
	title: 'Dashboard/Members/MemberOverviewTab',
	component: MemberOverviewTab,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The tab "Overzicht" of a dossier: a ban that stands first, then where the member stands (their yellow and red warns, a ban), their details from Discord, and their whole history. "Intrekken" shows for a warn that counts when the dossier passes `onRevoke`.',
			},
		},
	},
	args: {
		dossier: DOSSIER,
		onRevoke: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MemberOverviewTab>;

export const Default: Story = {};

export const Banned: Story = {
	args: {
		dossier: {
			...DOSSIER,
			standing: {
				yellow: 1,
				red: 0,
				isBanned: true,
			},
			bans: [STANDING_BAN, ...DOSSIER.bans],
			standingBan: STANDING_BAN,
		},
	},
};
