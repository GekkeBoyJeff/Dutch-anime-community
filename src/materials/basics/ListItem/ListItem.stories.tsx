import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ListItem from './ListItem';

const meta: Meta<typeof ListItem> = {
	title: 'Basics/ListItem',
	component: ListItem,
	parameters: {
		docs: {
			description: {
				component: 'One row of a list: an icon, a title with a line under it, and at the end a tag, a short text (value) and an icon, such as an arrow when the row leads somewhere. The quiet variant is a smaller row with the icon on its own, for a row at the foot of a card.',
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

export const Quiet: Story = {
	args: {
		variant: 'quiet',
		title: 'Goed om te weten',
		sub: 'Ingang, bandjes, parkeren, regels',
		icon: 'info',
		trailingIcon: 'chevron-right',
		url: '/dashboard/evenementen/',
	},
};

export const WithTag: Story = {
	args: {
		title: 'Hosting, november',
		sub: 'Declaratie · € 24,00',
		tag: {
			value: 'Te betalen',
			tone: 'yellow',
		},
		trailingIcon: 'chevron-right',
		url: '/dashboard/jij/declaraties/',
	},
};
