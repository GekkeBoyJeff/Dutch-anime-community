import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ListItem from './ListItem';

const meta: Meta<typeof ListItem> = {
	title: 'Basics/ListItem',
	component: ListItem,
	parameters: {
		docs: {
			description: {
				component: 'One row of a list: an icon, a title with a line under it, and at the end a short text (value) and an icon, such as an arrow when the row leads somewhere.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof ListItem>;

export const Default: Story = {
	args: {
		title: 'Gamenight',
		sub: 'Elke woensdag · 20:30 · Discord',
		icon: 'gamepad',
		trailingIcon: 'arrow-right',
		url: '/agenda/',
	},
};

