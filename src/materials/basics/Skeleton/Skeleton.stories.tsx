import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Skeleton from './Skeleton';

const meta: Meta<typeof Skeleton> = {
	title: 'Basics/Skeleton',
	component: Skeleton,
	parameters: {
		docs: { description: { component: 'A pale shape that holds the place of a line of text or a picture while it loads.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Skeleton>;

export const Default: Story = {
	args: {
		width: '60%',
		height: '0.875rem',
	},
};
