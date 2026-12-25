import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PublishEventDialog from './PublishEventDialog';

const meta: Meta<typeof PublishEventDialog> = {
	title: 'Dashboard/Events/PublishEventDialog',
	component: PublishEventDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		name: 'Samen naar de bios',
		open: true,
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PublishEventDialog>;

export const Default: Story = {};
