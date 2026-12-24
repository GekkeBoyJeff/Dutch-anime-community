import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { LOADED_CONVENTION } from '@/modules/cons/consStoryData';

import DeleteConventionDialog from './DeleteConventionDialog';

const meta: Meta<typeof DeleteConventionDialog> = {
	title: 'Dashboard/Cons/DeleteConventionDialog',
	component: DeleteConventionDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		convention: LOADED_CONVENTION,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof DeleteConventionDialog>;

export const Default: Story = {};
