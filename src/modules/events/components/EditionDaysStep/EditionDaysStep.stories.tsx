// Storybook stories for EditionDaysStep: two days chosen, the first until one in the night (Default), and the step
// before a day is picked, with last time's hours to come (Empty). The page keeps the days, so choosing here changes
// nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { EDITION_DAYS } from '@/modules/events/eventsStoryData';

import EditionDaysStep from './EditionDaysStep';

const meta: Meta<typeof EditionDaysStep> = {
	title: 'Dashboard/Events/EditionDaysStep',
	component: EditionDaysStep,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The step "Dagen" of a new edition of a con: the first and the last day on a calendar, and per day its opening hours from a list per half hour, which goes on into the night. On a phone a row opens the day in a sheet.',
			},
		},
	},
	args: {
		items: EDITION_DAYS,
		blockMinutes: 120,
		latestName: 'Zomer 2027',
		onPick: fn(),
		onItemChange: fn(),
		onRemove: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof EditionDaysStep>;

export const Default: Story = {};

export const Empty: Story = {
	args: {
		items: [],
	},
};
