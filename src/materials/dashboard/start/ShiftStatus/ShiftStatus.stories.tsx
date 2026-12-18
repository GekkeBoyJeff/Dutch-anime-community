// Storybook stories for ShiftStatus: before the viewer said anything (Default), once they said they come later (Later),
// and once they asked out of the shift (AskedOut). Never send the dialog: it saves.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { CON_TODAY, LATE_CON, OWN_SHIFT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import ShiftStatus from './ShiftStatus';

const meta: Meta<typeof ShiftStatus> = {
	title: 'Dashboard/Start/ShiftStatus',
	component: ShiftStatus,
	parameters: {
		layout: 'padded',
		dashboard: true,
		column: 5,
		docs: {
			description: {
				component: 'Whether the viewer is on time for a shift that starts later today: "Ik ben later", from when they are there, or that they asked out of it.',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		shift: OWN_SHIFT,
	},
};

export default meta;

type Story = StoryObj<typeof ShiftStatus>;

export const Default: Story = {};

export const Later: Story = {
	args: {
		edition: LATE_CON,
	},
};

export const AskedOut: Story = {
	args: {
		edition: {
			...CON_TODAY,
			withdrawals: [
				{
					id: 91,
					staff_id: 11,
					starts_at: OWN_SHIFT.startsAt.toISOString(),
					ends_at: OWN_SHIFT.endsAt.toISOString(),
					reason: null,
					status: 'open',
					created_at: OWN_SHIFT.startsAt.toISOString(),
					decided_at: null,
					decided_by: null,
					answer: null,
				},
			],
		},
	},
};
