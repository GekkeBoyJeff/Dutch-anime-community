// Storybook stories for RosterTab: the con's "Rooster" on its day for the event team, with the phase, the gap and Third
// Member's request to get out of the last block open in the panel beside the roster (Default), and the same roster for
// someone on the staff, with their own blocks and the notice (Staff). The con day is today, so the times are counted
// from the moment the story opens. Never press "Laten staan", "Uit het rooster" or "Inplannen": they save.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { ConventionWithdrawal } from '@/data/events/convention';
import { CON_TODAY, OWN_SHIFT } from '@/materials/dashboard/start/ConDay/ConDay.stories';

import RosterTab from './RosterTab';

const HOUR = 60 * 60 * 1000;

// Third Member's request to get out of the last block of the day, which starts when the viewer's shift ends, as
// roster_withdrawals gives it.
export const ROSTER_REQUEST: ConventionWithdrawal = {
	id: 71,
	staff_id: 13,
	starts_at: OWN_SHIFT.endsAt.toISOString(),
	ends_at: new Date(OWN_SHIFT.endsAt.getTime() + 2 * HOUR).toISOString(),
	reason: 'Mijn trein rijdt die middag niet.',
	status: 'open',
	created_at: new Date(Date.now() - 2 * HOUR).toISOString(),
	decided_at: null,
	decided_by: null,
};

const meta: Meta<typeof RosterTab> = {
	title: 'Dashboard/Events/RosterTab',
	component: RosterTab,
	// ROSTER_REQUEST is shared data, not a story: EventPage shows the same request on the con's pages.
	excludeStories: ['ROSTER_REQUEST'],
	parameters: {
		layout: 'padded',
		// Deciding a request, filling a gap and opening the roster again save from the tab.
		dashboard: true,
		docs: {
			description: {
				component: 'The "Rooster" tab of a con. The event team sees the phase above the roster, can open signing up again, and in a panel beside the roster decides a request to get out or fills a gap; someone on the staff sees the same roster with their own blocks in gold.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		convention: {
			...CON_TODAY,
			withdrawals: [ROSTER_REQUEST],
		},
		canEdit: true,
		contactName: 'Name Surname',
	},
};

export default meta;

type Story = StoryObj<typeof RosterTab>;

export const Default: Story = {};

export const Staff: Story = {
	args: {
		convention: CON_TODAY,
		canEdit: false,
	},
};
