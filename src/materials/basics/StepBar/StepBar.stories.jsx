import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StepBar from './StepBar';

const meta: Meta<typeof StepBar> = {
	title: 'Basics/StepBar',
	component: StepBar,
	args: {
		value: 2,
		count: 7,
	},
};

export default meta;

type Story = StoryObj<typeof StepBar>;

export const Default: Story = {};
