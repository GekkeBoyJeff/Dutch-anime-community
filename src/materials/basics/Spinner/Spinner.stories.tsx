import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Spinner from './Spinner';

const meta: Meta<typeof Spinner> = {
	title: 'Basics/Spinner',
	component: Spinner,
	parameters: {
		docs: { description: { component: 'A small spinning ring that shows something is loading. Screen readers hear its label instead.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Spinner>;

export const Default: Story = {
	args: {
		ariaLabel: 'Loading',
	},
};