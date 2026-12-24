import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { MONEY_CLAIM } from '@/modules/money/moneyStoryData';

import RejectClaimDialog from './RejectClaimDialog';

const meta: Meta<typeof RejectClaimDialog> = {
	title: 'Dashboard/Money/RejectClaimDialog',
	component: RejectClaimDialog,
	parameters: {
		docs: {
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
