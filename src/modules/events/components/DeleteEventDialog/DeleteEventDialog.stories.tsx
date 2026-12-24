import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { toEventToDelete } from '@/modules/events/data/events';
import { MEETUP } from '@/modules/events/eventsStoryData';

import DeleteEventDialog from './DeleteEventDialog';

const meta: Meta<typeof DeleteEventDialog> = {
	title: 'Dashboard/Events/DeleteEventDialog',
	component: DeleteEventDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
	args: {
		event: toEventToDelete(MEETUP),
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof DeleteEventDialog>;

export const Default: Story = {};
