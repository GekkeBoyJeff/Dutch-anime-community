import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { formatPercent } from '@/lib/calculatePercent';
import { formatEuros } from '@/lib/formatEuros';

import CountUp from './CountUp';

const meta: Meta<typeof CountUp> = {
	title: 'Basics/CountUp',
	component: CountUp,
};

export default meta;

type Story = StoryObj<typeof CountUp>;

export const Default: Story = {
	args: {
		value: 4512,
	},
};

export const Euros: Story = {
	args: {
		value: 132000,
		format: formatEuros,
	},
};

export const Percent: Story = {
	args: {
		value: 92,
		format: formatPercent,
	},
};
