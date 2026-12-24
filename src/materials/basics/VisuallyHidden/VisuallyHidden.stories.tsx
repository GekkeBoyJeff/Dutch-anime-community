import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import VisuallyHidden from './VisuallyHidden';

const meta: Meta<typeof VisuallyHidden> = {
	title: 'Basics/VisuallyHidden',
	component: VisuallyHidden,
};

export default meta;

type Story = StoryObj<typeof VisuallyHidden>;

export const Default: Story = {
	args: {
		value: 'Screen-reader only label',
	},
};
