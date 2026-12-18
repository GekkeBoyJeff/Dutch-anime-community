// Storybook stories for BlockPanel: a block a person short on a fixed roster, with one of the staff ticked and one who
// cannot that day (Default), and a block while the event team deals out the roster, with what everyone passed on
// (Dealing), and on a con day, when the event team asks who can (Asking). On a phone each is a sheet. The roster keeps who is ticked, so ticking here changes nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DEALT_CON, OPEN_CON } from '@/materials/dashboard/events/RosterTab/RosterTab.stories';

import BlockPanel from './BlockPanel';

const FIXED_CON = {
	...OPEN_CON,
	phase: 'fixed' as const,
};

const meta: Meta<typeof BlockPanel> = {
	title: 'Dashboard/Events/BlockPanel',
	component: BlockPanel,
	parameters: {
		layout: 'padded',
		column: 4,
		docs: {
			description: {
				component: 'The panel beside a con\'s roster for one block: who stands in it now, and who could, one or more to tick, with whoever cannot greyed under them. On a phone a sheet.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		edition: FIXED_CON,
		day: FIXED_CON.days[1],
		block: FIXED_CON.days[1]?.blocks[1],
		chosenIds: ['11'],
		isPending: false,
		onChosenIdsChange: fn(),
		onConfirm: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof BlockPanel>;

export const Default: Story = {};

export const Dealing: Story = {
	args: {
		edition: DEALT_CON,
		day: DEALT_CON.days[0],
		block: DEALT_CON.days[0]?.blocks[2],
		chosenIds: ['13', '14'],
		onRemove: fn(),
	},
};

export const Asking: Story = {
	args: {
		way: 'ask',
		chosenIds: ['11'],
		onWayChange: fn(),
	},
};
