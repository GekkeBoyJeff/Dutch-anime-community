import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DOSSIER_MEMBER } from '@/modules/members/membersStoryData';

import WarnDialog from './WarnDialog';

const meta: Meta<typeof WarnDialog> = {
	title: 'Dashboard/Members/WarnDialog',
	component: WarnDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		member: DOSSIER_MEMBER,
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
