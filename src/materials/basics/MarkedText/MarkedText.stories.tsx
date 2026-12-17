// Storybook stories for MarkedText: a text with the typed word marked twice, whatever its capitals.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MarkedText from './MarkedText';

const meta = {
	title: 'Basics/MarkedText',
	component: MarkedText,
	args: {
		text: 'planning@jaarbeurs.nl · Jaarbeurs Utrecht',
		query: 'jaar',
	},
} satisfies Meta<typeof MarkedText>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
