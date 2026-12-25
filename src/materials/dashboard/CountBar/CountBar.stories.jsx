import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CountBar from './CountBar';

const meta: Meta<typeof CountBar> = {
	title: 'Dashboard/CountBar',
	component: CountBar,
	parameters: {
		column: 4,
	},
};

export default meta;

type Story = StoryObj<typeof CountBar>;

export const Default: Story = {
	args: {
		label: 'Plekken bezet',
		value: 9,
		max: 12,
		ariaLabel: '9 van 12 plekken bezet',
	},
};
