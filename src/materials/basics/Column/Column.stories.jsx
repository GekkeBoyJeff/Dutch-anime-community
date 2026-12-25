import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Column from './Column';

const meta: Meta<typeof Column> = {
	title: 'Basics/Column',
	component: Column,
	parameters: {
		grid: true,
	},
	argTypes: {
		span: { control: 'object' },
		offset: { control: 'object' },
	},
};

export default meta;

type Story = StoryObj<typeof Column>;

export const Default: Story = {
	args: {
		span: 6,
		offset: 3,
		children: 'span 6, offset 3',
	},
};

