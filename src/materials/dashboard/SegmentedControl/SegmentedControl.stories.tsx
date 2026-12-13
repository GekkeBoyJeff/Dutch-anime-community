// Storybook stories for SegmentedControl: filters with counts (Default), a switch between days (Days), the compact
// size of a narrow panel, whose choices go on to a second line (Compact), and choices with a line under the word, the
// supporter tiers with the amount each starts at (Tiers).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SegmentedControl from './SegmentedControl';

const meta: Meta<typeof SegmentedControl> = {
	title: 'Dashboard/SegmentedControl',
	component: SegmentedControl,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The one control for filtering a list or switching between days: a track with the chosen choice as a white pill, each with an optional count or a line under the word.',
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

export const Pills: Story = {
	args: {
		ariaLabel: 'Welke formulieren',
		value: 'inbox',
		variant: 'pills',
		items: [
			{
				value: 'inbox',
				label: 'Alle',
				count: 6,
			},
			{
				value: 'help_mee',
				label: 'Help mee',
				count: 2,
			},
			{
				value: 'contact',
				label: 'Contact',
				count: 0,
			},
			{
				value: 'archive',
				label: 'Archief',
				icon: 'archive',
				count: 14,
				isApart: true,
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

export const Tiers: Story = {
	args: {
		ariaLabel: 'Niveau',
		value: 'kaikei',
		items: [
			{
				value: 'shatei',
				label: 'Shatei',
				sub: '€ 5,00',
			},
			{
				value: 'kaikei',
				label: 'Kaikei',
				sub: '€ 7,50',
			},
			{
				value: 'kyoudai',
				label: 'Kyoudai',
				sub: '€ 12,50',
			},
		],
	},
};
