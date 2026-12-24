import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { OWN_SHIFT } from '@/modules/events/eventsStoryData';

import ShiftLateDialog from './ShiftLateDialog';

const meta: Meta<typeof ShiftLateDialog> = {
	title: 'Dashboard/Start/ShiftLateDialog',
	component: ShiftLateDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		shift: OWN_SHIFT,
		contactName: 'Name',
		isPending: false,
		onReport: fn(),
		onAskOut: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ShiftLateDialog>;

export const Default: Story = {};

export const SaidBefore: Story = {
	args: {
		isLate: true,
	},
};
