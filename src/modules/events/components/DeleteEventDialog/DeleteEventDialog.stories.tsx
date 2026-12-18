// Storybook stories for DeleteEventDialog: deleting the meetup that seven people signed up for, who each get a
// notification with an optional message (Default). Without anyone on the list the message field is left out. Never press
// "Verwijderen": the page deletes the event.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { MEETUP } from '@/modules/events/components/SignUpCard/SignUpCard.stories';
import { toEventToDelete } from '@/modules/events/data/events';

import DeleteEventDialog from './DeleteEventDialog';

const meta: Meta<typeof DeleteEventDialog> = {
	title: 'Dashboard/Events/DeleteEventDialog',
	component: DeleteEventDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The dialog that deletes an event, from its ⋯ menu on "Overzicht" and "Concepten" and from the bottom of its form. Everyone on its list gets a notification that it does not go ahead, with an optional message; the page deletes the event.',
			},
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
