// Storybook stories for RosterTab: the con's "Rooster" on its day for the event team, with the phase, the gap and Third
// Member's request to get out of the last block open in the panel beside the roster (Default), and the same roster for
// someone on the staff, with their own blocks and the notice (Staff); with three people asked to fill the gap (Asked); while the staff chooses, with who has
// not yet (Open); while the event team deals out the roster (Dealing), once it is sent (Sent), and what the staff sees until
// then (StaffWaiting). The con day is today, so the times are counted from the moment the story opens. Never press a
// button that saves: "Laten staan", "Uit het rooster", "… inplannen", "Herinnering sturen", "Versturen" and the like.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import type { ConEditionWithdrawal } from '@/modules/events/data/conEdition';
import { CON_TODAY, DEALT_CON, OPEN_CON, OWN_SHIFT, STAY_ASK } from '@/modules/events/eventsStoryData';

import RosterTab from './RosterTab';

// Third Member's request to get out of the last block of the day, which starts when the viewer's shift ends, as
// roster_withdrawals gives it.
export const ROSTER_REQUEST: ConEditionWithdrawal = {
	id: 71,
	staff_id: 13,
	starts_at: OWN_SHIFT.endsAt.toISOString(),
	ends_at: new Date(OWN_SHIFT.endsAt.getTime() + 2 * MILLISECONDS_PER_HOUR).toISOString(),
	reason: 'Mijn trein rijdt die middag niet.',
	answer: null,
	status: 'open',
	created_at: new Date(Date.now() - 2 * MILLISECONDS_PER_HOUR).toISOString(),
	decided_at: null,
	decided_by: null,
};

const meta: Meta<typeof RosterTab> = {
	title: 'Dashboard/Events/RosterTab',
	component: RosterTab,
	// Shared data, not stories: EventPage and "Mijn blokken" show the same request.
	excludeStories: ['ROSTER_REQUEST'],
	parameters: {
		layout: 'padded',
		// Deciding a request, filling a gap and opening the roster again save from the tab.
		dashboard: true,
		docs: {
			description: {
				component: 'The "Rooster" tab of a con. The event team sees the phase above the roster with the step it asks, and in a panel beside the roster puts people in a block, decides a request to get out, or sees who has not chosen yet; someone on the staff sees the same roster with their own blocks dark.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		edition: {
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
		edition: CON_TODAY,
		canEdit: false,
	},
};

export const Asked: Story = {
	args: {
		edition: {
			...CON_TODAY,
			shiftAsks: [STAY_ASK],
		},
	},
};

export const Open: Story = {
	args: {
		edition: OPEN_CON,
	},
};

export const Dealing: Story = {
	args: {
		edition: DEALT_CON,
	},
};

export const Sent: Story = {
	args: {
		edition: {
			...DEALT_CON,
			settings: {
				...DEALT_CON.settings,
				roster_sent_at: new Date().toISOString(),
			},
			phase: 'fixed',
		},
	},
};

export const StaffWaiting: Story = {
	args: {
		edition: DEALT_CON,
		canEdit: false,
	},
};
