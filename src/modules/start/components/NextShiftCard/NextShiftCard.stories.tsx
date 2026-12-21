// Storybook stories for NextShiftCard: "Je volgende shift" for the block the viewer stands in at the con (Default), and
// at a con that is an edition of a convention, with "Goed om te weten" to its "Informatie" (AtConvention).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, OWN_SHIFT } from '@/modules/start/components/ConDay/ConDay.stories';

import NextShiftCard from './NextShiftCard';

const meta: Meta<typeof NextShiftCard> = {
	title: 'Dashboard/Start/NextShiftCard',
	component: NextShiftCard,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Je volgende shift" before a con: when it is and how many days away, at which con and stand, and the way to the roster and "Mijn blokken", and at a con that is an edition of a convention to its "Informatie" ("Goed om te weten").',
			},
		},
	},
	args: {
		upcoming: {
			edition: CON_TODAY,
			shift: OWN_SHIFT,
		},
		now: new Date(),
	},
};

export default meta;

type Story = StoryObj<typeof NextShiftCard>;

export const Default: Story = {};

export const AtConvention: Story = {
	args: {
		upcoming: {
			edition: {
				...CON_TODAY,
				settings: {
					...CON_TODAY.settings,
					convention_id: 1,
				},
			},
			shift: OWN_SHIFT,
		},
	},
};
