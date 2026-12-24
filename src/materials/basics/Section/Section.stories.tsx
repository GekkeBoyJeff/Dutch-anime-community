import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Section, { COLORSETS } from './Section';

const meta: Meta<typeof Section> = {
	title: 'Basics/Section',
	component: Section,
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
			options: [undefined, ...COLORSETS],
		},
	},
};

export default meta;

type Story = StoryObj<typeof Section>;

export const Default: Story = {};

