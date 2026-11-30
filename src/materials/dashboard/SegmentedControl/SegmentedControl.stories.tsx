// Storybook stories for SegmentedControl: filters with counts (Default), a switch between days (Days), and the compact
// size of a narrow panel, whose choices go on to a second line (Compact).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SegmentedControl from './SegmentedControl';

const meta: Meta<typeof SegmentedControl> = {
	title: 'Dashboard/SegmentedControl',
	component: SegmentedControl,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The one control for filtering a list or switching between days: a track with the chosen choice as a white pill, each with an optional count.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SegmentedControl>;

export const Default: Story = {
	args: {
		ariaLabel: 'Welke formulieren',
		value: 'all',
		items: [
			{
				value: 'all',
				label: 'Alles',
				count: 6,
			},
			{
				value: 'help_mee',
				label: 'Help mee',
				count: 1,
			},
			{
				value: 'partners',
				label: 'Partners',
				count: 1,
			},
		],
	},
};

export const Days: Story = {
	args: {
		ariaLabel: 'Dag',
		value: 'Zondag',
		items: [
			{
				value: 'Zaterdag',
				label: 'Zaterdag',
			},
			{
				value: 'Zondag',
				label: 'Zondag',
			},
		],
	},
};

export const Compact: Story = {
	args: {
		ariaLabel: 'Soort',
		value: 'quote',
		size: 'compact',
		items: [
			{
				value: 'quote',
				label: 'Citaat',
			},
			{
				value: 'large',
				label: 'Groot citaat',
			},
			{
				value: 'photo',
				label: 'Foto',
			},
			{
				value: 'invite',
				label: 'Uitnodiging',
			},
		],
	},
};
