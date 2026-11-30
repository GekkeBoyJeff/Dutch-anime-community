import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Section from './Section';

const meta: Meta<typeof Section> = {
	title: 'Basics/Section',
	component: Section,
	parameters: {
		docs: { description: { component: 'One block of a page, with rounded corners. `size` sets its padding (s for a header or strip, m for most blocks, l for the hero); `colorset` gives it its own colours.' } },
	},
	args: {
		size: 'm',
		children: 'Spelletjesavonden, watch parties en samen naar de con.',
	},
	argTypes: {
		size: {
			control: 'inline-radio',
			options: ['s', 'm', 'l'],
		},
		colorset: {
			control: 'select',
			options: [undefined, 'white', 'light', 'secondary', 'primary', 'dark'],
		},
	},
};

export default meta;

type Story = StoryObj<typeof Section>;

export const Default: Story = {};

