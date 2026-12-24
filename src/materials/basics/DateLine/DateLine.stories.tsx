import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import DateLine from './DateLine';

const meta: Meta<typeof DateLine> = {
	title: 'Basics/DateLine',
	component: DateLine,
};

export default meta;

type Story = StoryObj<typeof DateLine>;

export const Default: Story = {
	args: {
		date: '21 november',
		day: 'zaterdag',
	},
};
