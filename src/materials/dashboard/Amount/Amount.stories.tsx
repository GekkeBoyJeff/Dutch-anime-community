// Storybook stories for Amount: one amount of money as it stands at the top of a panel.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Amount from './Amount';

const meta: Meta<typeof Amount> = {
	title: 'Dashboard/Amount',
	component: Amount,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'An amount of money, large at the top of a panel, with a line under it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Amount>;

export const Default: Story = {
	args: {
		value: '46,80',
	},
};
