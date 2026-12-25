import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Category from './Category';

const meta: Meta<typeof Category> = {
	title: 'Dashboard/Category',
	component: Category,
};

export default meta;

type Story = StoryObj<typeof Category>;

export const Default: Story = {
	args: {
		value: 'Materiaal',
		color: 'yellow',
	},
};
