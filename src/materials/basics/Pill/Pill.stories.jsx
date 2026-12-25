import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Pill from './Pill';

const meta: Meta<typeof Pill> = {
	title: 'Basics/Pill',
	component: Pill,
};

export default meta;

type Story = StoryObj<typeof Pill>;

export const Default: Story = {
	args: {
		value: 'Meetups',
		count: 4,
	},
};

