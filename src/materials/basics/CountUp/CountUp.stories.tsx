// Storybook stories for CountUp: a count (Default), an amount in cents (Euros) and a share (Percent).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { formatPercent } from '@/lib/calculatePercent';
import { formatEuros } from '@/lib/formatEuros';

import CountUp from './CountUp';

const meta: Meta<typeof CountUp> = {
	title: 'Basics/CountUp',
	component: CountUp,
	parameters: {
		docs: { description: { component: 'A number that stands by itself: it counts up from 0 once it scrolls into view, and on to the next number when it changes. Without JavaScript, or with reduced motion switched on, it shows the final number straight away.' } },
	},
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
