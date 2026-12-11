// Storybook stories for RevokeWarnDialog: revoking a yellow warn that still counts, from the history of a dossier
// (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import RevokeWarnDialog from './RevokeWarnDialog';

const meta: Meta<typeof RevokeWarnDialog> = {
	title: 'Dashboard/Members/RevokeWarnDialog',
	component: RevokeWarnDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Warn intrekken, from the history of a dossier: for a warn that was wrong. "Intrekken" stays off until there is a reason.',
			},
			story: {
				inline: false,
				height: '30rem',
			},
		},
	},
	args: {
		warn: {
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
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RevokeWarnDialog>;

export const Default: Story = {};
