// Storybook stories for PrintHead: the top of the printed year overview (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PrintHead from './PrintHead';

const meta: Meta<typeof PrintHead> = {
	title: 'Dashboard/PrintHead',
	component: PrintHead,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The top of a printed DAC page: the name with what the page is under it, and a line below them.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PrintHead>;

export const Default: Story = {
	args: {
		text: 'Jaaroverzicht 2026',
	},
};
