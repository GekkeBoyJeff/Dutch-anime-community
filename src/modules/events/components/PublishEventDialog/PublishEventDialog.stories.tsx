// Storybook stories for PublishEventDialog: the question before the draft "Samen naar de bios" goes live, with where it
// will appear (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PublishEventDialog from './PublishEventDialog';

const meta: Meta<typeof PublishEventDialog> = {
	title: 'Dashboard/Events/PublishEventDialog',
	component: PublishEventDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The question before an event goes live, from its page and from its form: where it will appear (the agenda, and a notification for whoever has those switched on). Nothing is posted in Discord, so it says to share the link yourself.',
			},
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
