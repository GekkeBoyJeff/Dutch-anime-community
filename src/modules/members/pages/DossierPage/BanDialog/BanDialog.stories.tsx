import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DOSSIER_MEMBER } from '@/modules/members/membersStoryData';

import BanDialog from './BanDialog';

const meta: Meta<typeof BanDialog> = {
	title: 'Dashboard/Members/BanDialog',
	component: BanDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		member: DOSSIER_MEMBER,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BanDialog>;

export const Default: Story = {};

export const AfterThirdRed: Story = {
	args: {
		reason: 'Derde rode warn',
	},
};
