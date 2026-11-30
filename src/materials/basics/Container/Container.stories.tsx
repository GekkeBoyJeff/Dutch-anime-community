import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Container from './Container';

const meta: Meta<typeof Container> = {
	title: 'Basics/Container',
	component: Container,
	parameters: {
		docs: { description: { component: 'The content of a section, centred. Wider than 1440 it stops growing.' } },
	},
};

export default meta;

type Story = StoryObj<typeof Container>;

export const Default: Story = {
	args: {
		children: 'Elke week een spelletjesavond en een watch party op Discord.',
	},
};
