// Storybook stories for Hint: one muted line with an icon.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Hint from './Hint';

const meta: Meta<typeof Hint> = {
	title: 'Dashboard/Hint',
	component: Hint,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'One muted line under a list or a field that says where something comes from or what happens next.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Hint>;

export const Default: Story = {
	args: {
		text: 'Amelia zet ze hier zodra Ticket Tool een ticket sluit.',
		icon: 'discord',
	},
};
