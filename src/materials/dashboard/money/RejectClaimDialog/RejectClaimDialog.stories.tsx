// Storybook stories for RejectClaimDialog: "Declaratie afkeuren" for an open claim, with the usual reasons and a word to
// the member (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { MONEY_CLAIM } from '@/materials/dashboard/money/ClaimPanel/ClaimPanel.stories';

import RejectClaimDialog from './RejectClaimDialog';

const meta: Meta<typeof RejectClaimDialog> = {
	title: 'Dashboard/Money/RejectClaimDialog',
	component: RejectClaimDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Declaratie afkeuren": why, and a word to the member, who gets both as a push. The dialog only asks; the page rejects the claim, and the database refuses a claim of your own.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		claim: MONEY_CLAIM,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof RejectClaimDialog>;

export const Default: Story = {};
