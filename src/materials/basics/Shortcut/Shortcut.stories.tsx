import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Shortcut from './Shortcut';

const meta: Meta<typeof Shortcut> = {
	title: 'Basics/Shortcut',
	component: Shortcut,
};

export default meta;

type Story = StoryObj<typeof Shortcut>;

export const Default: Story = {
	args: {
		value: 'esc',
	},
};
