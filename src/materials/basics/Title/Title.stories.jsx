import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Title from './Title';

const meta: Meta<typeof Title> = {
	title: 'Basics/Title',
	component: Title,
	argTypes: {
		size: {
			control: 'select',
			options: ['display', 'headline', 1, 2, 3, 4, 'part', 'card', 'section', 'caption', 'caption-caps'],
		},
		element: {
			control: 'select',
			options: [undefined, 'h1', 'h2', 'h3', 'h4', 'p', 'span', 'div'],
			description: 'The HTML tag. Omit to use the heading that matches the size.',
		},
	},
};

export default meta;

type Story = StoryObj<typeof Title>;

export const Default: Story = {
	args: {
		value: 'Tot op Discord.',
	},
};

export const Display: Story = {
	args: {
		value: 'Dit gaat er gebeuren.',
		size: 'display',
	},
};

