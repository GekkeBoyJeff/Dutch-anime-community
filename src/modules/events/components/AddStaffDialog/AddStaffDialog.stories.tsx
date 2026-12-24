import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { HOST_SEARCH_ANSWERS } from '@/modules/events/eventsStoryData';

import AddStaffDialog from './AddStaffDialog';

const meta: Meta<typeof AddStaffDialog> = {
	title: 'Dashboard/Events/AddStaffDialog',
	component: AddStaffDialog,
	parameters: {
		// The member search reads a query.
		dashboard: true,
		msw: HOST_SEARCH_ANSWERS,
		docs: {
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		open: true,
		takenMemberIds: [2],
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AddStaffDialog>;

export const Default: Story = {};
