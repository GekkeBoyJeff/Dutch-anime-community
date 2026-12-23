import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Progress from './Progress';

const meta: Meta<typeof Progress> = {
	title: 'Basics/Progress',
	component: Progress,
	parameters: {
		docs: { description: { component: 'A bar that fills up to show how far a task has come.' } },
	},
	argTypes: {
		value: { control: {
			type: 'range',
			min: 0,
			max: 100,
			step: 1,
		} },
	},
};

export default meta;

type Story = StoryObj<typeof Progress>;

export const Default: Story = {
	args: {
		value: 60,
		ariaLabel: 'Upload progress',
	},
};

// Nobody can say how far it is.
export const Running: Story = {
	args: {
		ariaLabel: 'Inloggen',
	},
};
