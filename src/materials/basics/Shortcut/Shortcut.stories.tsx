import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Shortcut from './Shortcut';

const meta: Meta<typeof Shortcut> = {
	title: 'Basics/Shortcut',
	component: Shortcut,
	parameters: {
		docs: { description: { component: 'One key on the keyboard, drawn as a small key cap, such as esc.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Shortcut>;

export const Default: Story = {
	args: {
		value: 'esc',
	},
};
