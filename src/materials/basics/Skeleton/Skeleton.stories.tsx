import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Skeleton from './Skeleton';

const meta: Meta<typeof Skeleton> = {
	title: 'Basics/Skeleton',
	component: Skeleton,
};

export default meta;

type Story = StoryObj<typeof Skeleton>;

export const Default: Story = {
	args: {
		width: '60%',
		height: '0.875rem',
	},
};
