// Storybook stories for Category: one category of a cost, as its coloured square and its word.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Category from './Category';

const meta: Meta<typeof Category> = {
	title: 'Dashboard/Category',
	component: Category,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The kind of a cost, an income or a message: a coloured square and a word. The colour only tells categories apart.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Category>;

export const Default: Story = {
	args: {
		value: 'Materiaal',
		color: 'yellow',
	},
};
