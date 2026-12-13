// Storybook stories for SummaryRow: the row of "Supporter" with an icon in a dark square (Default), and the row of
// "Badges" with a small stamp per badge (WithStamps). The other looks of the square are in the controls (tone).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import SummaryRow from './SummaryRow';

const meta: Meta<typeof SummaryRow> = {
	title: 'Dashboard/SummaryRow',
	component: SummaryRow,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The row on a card\'s surface that sums up one subject and leads to its page: an icon in a square or a few small stamps at the start, a title with one line under it, and an arrow. The title is the link, stretched over the surface the row stands on, so the whole surface leads there. "Je status", "Supporter" and "Badges" on Start and Jij use it.',
			},
		},
	},
	args: {
		title: 'Kaikei-supporter',
		sub: 'Sinds maart 2025',
		url: '/dashboard/jij/supporter/',
		icon: 'heart',
		tone: 'dark',
	},
};

export default meta;

type Story = StoryObj<typeof SummaryRow>;

export const Default: Story = {};

export const WithStamps: Story = {
	args: {
		title: '3 badges',
		sub: 'Volgende kans: Dutch Comic Con, 21 nov',
		url: '/dashboard/jij/badges/',
		icon: undefined,
		tone: undefined,
		stamps: [
			{
				value: 'DCC',
				text: '’25',
				tone: 'purple',
			},
			{
				value: 'HMIA',
				text: '’26',
				tone: 'yellow',
			},
			{
				value: 'DCC',
				text: '’26',
				tone: 'green',
			},
		],
	},
};
