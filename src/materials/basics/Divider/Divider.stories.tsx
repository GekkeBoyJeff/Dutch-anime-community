import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Divider from './Divider';

const meta: Meta<typeof Divider> = {
	title: 'Basics/Divider',
	component: Divider,
	parameters: {
		docs: { description: { component: 'A thin line across the width that separates two parts of a page.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Divider>;

export const Default: Story = {
	args: {},
};
