// Storybook stories for AmountPicker: the middle tier chosen (Default), and an amount of your own that reaches a tier
// (Own). Choosing "Eigen bedrag" turns the bar into the field to type it in.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import AmountPicker from './AmountPicker';

const meta: Meta<typeof AmountPicker> = {
	title: 'Components/AmountPicker',
	component: AmountPicker,
	parameters: {
		docs: { description: { component: 'Choosing how much to give to DAC, once, on Ko-fi: the amounts of the supporter tiers in one bar, or an amount of your own, and the button with the amount in it. The page keeps the choice.' } },
	},
	args: {
		value: {
			option: 'kaikei',
			ownAmount: '',
		},
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AmountPicker>;

export const Default: Story = {};

export const Own: Story = {
	args: {
		value: {
			option: 'own',
			ownAmount: '20',
		},
	},
};
