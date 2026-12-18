// Storybook stories for BanDialog: banning a member from the button "Ban" on their dossier, with an empty reason
// (Default), and the dialog as it opens by itself after a second red warn, filled in (AfterSecondRed).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import type { DossierMember } from '@/modules/members/data/dossier';

import BanDialog from './BanDialog';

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

const meta: Meta<typeof BanDialog> = {
	title: 'Dashboard/Members/BanDialog',
	component: BanDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Bannen, from a dossier: the reason, whether Amelia bans them in Discord too, and that a ban has no end date. "Bannen" stays off until there is a reason.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		member: MEMBER,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BanDialog>;

export const Default: Story = {};

export const AfterSecondRed: Story = {
	args: {
		reason: 'Tweede rode warn',
	},
};
