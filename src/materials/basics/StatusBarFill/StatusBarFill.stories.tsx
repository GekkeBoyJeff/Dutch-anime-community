import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StatusBarFill from './StatusBarFill';

const meta: Meta<typeof StatusBarFill> = {
	title: 'Basics/StatusBarFill',
	component: StatusBarFill,
};

export default meta;

type Story = StoryObj<typeof StatusBarFill>;

export const Default: Story = {
	args: {},
};
