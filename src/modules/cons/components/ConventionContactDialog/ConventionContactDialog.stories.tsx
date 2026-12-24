import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import ConventionContactDialog from './ConventionContactDialog';

const meta: Meta<typeof ConventionContactDialog> = {
	title: 'Dashboard/Cons/ConventionContactDialog',
	component: ConventionContactDialog,
	parameters: {
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		conventionName: 'Dutch Comic Con',
		isPending: false,
		onClose: fn(),
		onConfirm: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ConventionContactDialog>;

export const Default: Story = {};

export const Edit: Story = {
	args: {
		contact: {
			name: 'Name Surname',
			role: 'Programma en panels',
			organisation: 'Dutch Comic Con',
			email: 'programma@example.com',
			phone: '06 12 34 56 78',
			note: 'Belt liever dan dat ze mailt',
		},
	},
};
