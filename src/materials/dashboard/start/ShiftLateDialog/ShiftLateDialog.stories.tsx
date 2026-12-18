// Storybook stories for ShiftLateDialog: how much later someone on the staff is for their shift (Default), and the same once
// they said so before, when they can also be on time after all (SaidBefore). It only asks, so "Versturen" saves nothing.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { OWN_SHIFT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ShiftLateDialog from './ShiftLateDialog';

const meta: Meta<typeof ShiftLateDialog> = {
	title: 'Dashboard/Start/ShiftLateDialog',
	component: ShiftLateDialog,
	parameters: {
		docs: {
			description: {
				component: '"Lukt 10:00 niet?" on Start on a con day: how much later someone on the staff is for their shift, or that they cannot come today, with a line for who hears it.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		shift: OWN_SHIFT,
		contactName: 'Name',
		isPending: false,
		onReport: fn(),
		onAskOut: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof ShiftLateDialog>;

export const Default: Story = {};

export const SaidBefore: Story = {
	args: {
		isLate: true,
	},
};
