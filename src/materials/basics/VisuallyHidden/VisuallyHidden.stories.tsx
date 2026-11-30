import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import VisuallyHidden from './VisuallyHidden';

const meta: Meta<typeof VisuallyHidden> = {
	title: 'Basics/VisuallyHidden',
	component: VisuallyHidden,
	parameters: {
		docs: { description: { component: 'Text that is invisible on screen but read out by screen readers, such as the name of a button that only shows an icon.' } },
	},
};

export default meta;

type Story = StoryObj<typeof VisuallyHidden>;

export const Default: Story = {
	args: {
		value: 'Screen-reader only label',
	},
};
