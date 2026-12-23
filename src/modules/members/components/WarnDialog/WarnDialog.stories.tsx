// Storybook stories for WarnDialog: a warn for a member who already has a yellow one, with the line that two yellows
// become a red and the mute of a day (Default), and one who also has two reds, so this warn is a ban (BeforeABan).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { DossierMember } from '@/modules/members/data/dossier';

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

const meta: Meta<typeof WarnDialog> = {
	title: 'Dashboard/Members/WarnDialog',
	component: WarnDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Warn geven, from a dossier: yellow or red, and the reason. It says ahead when two yellows become a red, when a third red is a reason to ban, and which mute to give in Discord.',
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
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof WarnDialog>;

export const Default: Story = {};

export const BeforeABan: Story = {
	args: {
		standing: {
			yellow: 1,
			red: 2,
			isBanned: false,
		},
	},
};
