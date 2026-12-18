// Storybook stories for ShiftCard: the viewer's shift that is on now, with who stands with them (Default), and the same
// shift once it is over (Done).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, OWN_SHIFT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ShiftCard from './ShiftCard';

const meta: Meta<typeof ShiftCard> = {
	title: 'Dashboard/Start/ShiftCard',
	component: ShiftCard,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 5,
		docs: {
			description: {
				component: 'One shift of the viewer on a con day: a label, its times, where it is and who stands with them. Light yellow for the shift that is on or still to come, a light surface once it is over.',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		shift: OWN_SHIFT,
		label: 'Nu op de stand · nog 29 minuten',
		text: 'Stand B12 · ingang staff Noord',
	},
};

export default meta;

type Story = StoryObj<typeof ShiftCard>;

export const Default: Story = {};

export const Done: Story = {
	args: {
		label: 'Je shift zit erop · dank je!',
		text: 'Zaterdag · Stand B12',
		isDone: true,
	},
};
