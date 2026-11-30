// Storybook stories for NumberTile: a number with a change in a pill (Default), and with a line of context instead
// (WithContext).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import NumberTile from './NumberTile';

const meta: Meta<typeof NumberTile> = {
	title: 'Dashboard/NumberTile',
	component: NumberTile,
	parameters: {
		layout: 'padded',
		column: 3,
		docs: {
			description: {
				component: 'One number at the top of an overview page: a label, the number, and a change in a pill or one line of context.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NumberTile>;

export const Default: Story = {
	args: {
		label: 'Leden',
		value: '4.512',
		change: {
			value: '+86 deze maand',
			tone: 'good',
		},
	},
};

export const WithContext: Story = {
	args: {
		label: 'Kosten',
		value: '€ 1.320,00',
		context: '7 kosten, 2 declaraties open',
	},
};
