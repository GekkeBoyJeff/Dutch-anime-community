// Storybook stories for StepBar: the second of seven steps.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StepBar from './StepBar';

const meta: Meta<typeof StepBar> = {
	title: 'Basics/StepBar',
	component: StepBar,
	parameters: {
		docs: { description: { component: 'A bar in as many parts as a task has steps, filled up to the step on screen. The words beside it say the same.' } },
	},
	args: {
		value: 2,
		count: 7,
	},
};

export default meta;

type Story = StoryObj<typeof StepBar>;

export const Default: Story = {};
