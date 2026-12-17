import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Alert from './Alert';

const meta: Meta<typeof Alert> = {
	title: 'Basics/Alert',
	component: Alert,
	parameters: {
		docs: { description: { component: 'A message box that stays in the page, coloured by how serious it is. Warnings and errors are read out by screen readers straight away.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Alert>;

export const Default: Story = {
	args: {
		variant: 'info',
		title: 'Heads up',
		value: 'This is an informational message for the reader.',
	},
};

export const Warning: Story = {
	args: {
		...Default.args,
		variant: 'warning',
		title: 'Almost full',
		value: 'You are close to your storage limit.',
	},
};

export const Error: Story = {
	args: {
		...Default.args,
		variant: 'error',
		icon: 'warning',
		title: 'Something went wrong',
		value: 'We could not complete your request.',
	},
};
