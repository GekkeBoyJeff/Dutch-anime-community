// Storybook stories for NewConventionEditionDialog: "Nieuwe editie" of a convention whose latest edition has a stand,
// an entrance, a ticket link and blocks of 2 hours for 3 to 6 people (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import NewConventionEditionDialog from './NewConventionEditionDialog';

const meta: Meta<typeof NewConventionEditionDialog> = {
	title: 'Dashboard/Cons/NewConventionEditionDialog',
	component: NewConventionEditionDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Nieuwe editie" on a convention: the name and the days of its next edition, and what that edition takes over from the latest one. It only asks; the page makes the edition.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		conventionName: 'Dutch Comic Con',
		latestEdition: {
			eventId: 12,
			name: 'Zomer 2027',
			stand: 'F12',
			staffEntrance: 'hal 7 noord',
			ticketUrl: 'example.com/tickets',
			blockMinutes: 120,
			minPerBlock: 3,
			maxPerBlock: 6,
		},
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof NewConventionEditionDialog>;

export const Default: Story = {};
