// Storybook stories for ShiftAskCard: someone on the staff is asked to stay longer (Default), or to stand in a block
// apart from their shift (Apart), and what they see when someone else said yes first (Arranged). Never press an answer:
// it saves.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, STAY_ASK, TODAY_DAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ShiftAskCard from './ShiftAskCard';

const meta: Meta<typeof ShiftAskCard> = {
	title: 'Dashboard/Start/ShiftAskCard',
	component: ShiftAskCard,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 5,
		docs: {
			description: {
				component: 'The question to someone on the staff whether they can fill an open place in the roster, on Start on a con day, with who stands there already; once someone else said yes first, that it is arranged.',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		ask: STAY_ASK,
		// The last block of today, which is a person short.
		block: TODAY_DAY.blocks[2],
		day: TODAY_DAY,
	},
};

export default meta;

type Story = StoryObj<typeof ShiftAskCard>;

export const Default: Story = {};

export const Apart: Story = {
	args: {
		day: {
			...TODAY_DAY,
			blocks: TODAY_DAY.blocks.map((block) => ({
				...block,
				staffIds: block.staffIds.filter((staffId) => staffId !== 11),
			})),
		},
	},
};

export const Arranged: Story = {
	args: {
		ask: {
			...STAY_ASK,
			filledBy: 12,
			filledAt: new Date(),
		},
	},
};
