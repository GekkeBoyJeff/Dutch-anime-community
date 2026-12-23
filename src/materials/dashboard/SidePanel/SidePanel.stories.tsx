// Storybook stories for SidePanel: deciding a request, with both ways to decide it (Default), the same as a sheet
// (Sheet), and something only to look at (NothingToDecide).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import SidePanel from './SidePanel';

const meta: Meta<typeof SidePanel> = {
	title: 'Dashboard/SidePanel',
	component: SidePanel,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'One thing to look at and decide, beside the list or the roster it comes from. A card beside the list, or a sheet from the bottom where the list takes the whole width.',
			},
			story: {
				inline: false,
				height: '28rem',
			},
		},
	},
	args: {
		title: 'Name Surname kan toch niet',
		text: 'Zondag 14:00 – 16:00',
		tag: {
			value: 'Vraag',
			tone: 'yellow',
		},
		children: 'Haal je diegene eruit, dan is het 1 tekort.',
		confirmLabel: 'Uit het rooster',
		action: {
			value: 'Laten staan',
			variant: 'outline',
		},
		onConfirm: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SidePanel>;

export const Default: Story = {};

export const Sheet: Story = {
	args: {
		isSheet: true,
	},
};

export const NothingToDecide: Story = {
	args: {
		title: '€ 18,99',
		text: 'Printwerk flyers · Name Surname',
		tag: {
			value: 'Open',
			tone: 'yellow',
		},
		children: 'Dit is je eigen declaratie. Iemand anders van Geld keurt hem goed of af.',
		confirmLabel: undefined,
		action: undefined,
	},
};
