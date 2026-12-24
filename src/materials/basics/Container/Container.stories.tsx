import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Container from './Container';

const meta: Meta<typeof Container> = {
	title: 'Basics/Container',
	component: Container,
};

export default meta;

type Story = StoryObj<typeof Container>;

export const Default: Story = {
	args: {
		children: 'Elke week een spelletjesavond en een watch party op Discord.',
	},
};
