// Storybook stories for PackingNightCard: nothing chosen yet (Default), and one thing that goes home with Second Member
// (Arranged). Never press "Laten weten": it saves.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { TODAY_DAY, TWO_DAY_CON } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import PackingNightCard from './PackingNightCard';

const meta: Meta<typeof PackingNightCard> = {
	title: 'Dashboard/Start/PackingNightCard',
	component: PackingNightCard,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 7,
		docs: {
			description: {
				component: '"Vannacht mee naar huis" on Start for the event team, on a con of more days: per thing on the packing list who takes it home tonight, or that it stays at the stand.',
			},
		},
	},
	args: {
		edition: TWO_DAY_CON,
		day: TODAY_DAY,
		nextDay: TWO_DAY_CON.days[1],
	},
};

export default meta;

type Story = StoryObj<typeof PackingNightCard>;

export const Default: Story = {};

export const Arranged: Story = {
	args: {
		edition: {
			...TWO_DAY_CON,
			packingNights: [
				{
					item_id: 51,
					day_id: TODAY_DAY.id,
					staff_id: 12,
				},
			],
		},
		day: {
			...TODAY_DAY,
			nightArrangedAt: new Date(),
		},
	},
};
