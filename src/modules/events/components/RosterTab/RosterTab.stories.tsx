// Storybook stories for RosterTab: the con's "Rooster" on its day for the event team, with the phase, the gap and Third
// Member's request to get out of the last block open in the panel beside the roster (Default), and the same roster for
// someone on the staff, with their own blocks and the notice (Staff); with three people asked to fill the gap (Asked); while the staff chooses, with who has
// not yet (Open); while the event team deals out the roster (Dealing), once it is sent (Sent), and what the staff sees until
// then (StaffWaiting). The con day is today, so the times are counted from the moment the story opens. Never press a
// button that saves: "Laten staan", "Uit het rooster", "… inplannen", "Herinnering sturen", "Versturen" and the like.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { getDutchDay, parseDutchDateTime } from '@/lib/formatDates';
import type { ConEditionDay, ConEditionStaff, ConEditionWithdrawal, LoadedConEdition } from '@/modules/events/data/conEdition';
import { CON_TODAY, OWN_SHIFT, STAY_ASK } from '@/modules/start/components/ConDay/ConDay.stories';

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

const DAY = 24 * MILLISECONDS_PER_HOUR;

// Someone on the staff without an account.
const STAND_FRIEND: ConEditionStaff = {
	id: 14,
	name: 'Friend Surname',
	isMe: false,
};

// One day of a con some days from now: blocks of two hours from 10:00, with who stands in each, as staff ids.
const buildComingDay = (id: number, daysAhead: number, staffIds: number[][]): ConEditionDay => {
	const day = getDutchDay(new Date(Date.now() + daysAhead * DAY));
	const firstStart = parseDutchDateTime(`${day}T10:00`).getTime();

	return {
		id,
		day,
		date: parseDutchDateTime(`${day}T12:00`),
		opensAt: '10:00',
		closesAt: `${10 + 2 * staffIds.length}:00`,
		blocks: staffIds.map((ids, index) => ({
			id: id * 10 + index,
			dayId: id,
			startsAt: new Date(firstStart + index * 2 * MILLISECONDS_PER_HOUR),
			endsAt: new Date(firstStart + (index + 1) * 2 * MILLISECONDS_PER_HOUR),
			staffIds: ids,
			hasStarted: false,
			isOver: false,
		})),
	};
};

// The con two weeks from now, over two days, while its staff still chooses: Third Member and the friend without an
// account stand nowhere yet, and one block is a person short. "Mijn blokken" shows the same con.
export const OPEN_CON: LoadedConEdition = {
	...CON_TODAY,
	settings: {
		...CON_TODAY.settings,
		signup_closes_at: new Date(Date.now() + 7 * DAY).toISOString(),
	},
	staff: [...CON_TODAY.staff, STAND_FRIEND],
	days: [
		buildComingDay(41, 14, [[11, 12], [11, 12], [12], []]),
		buildComingDay(42, 15, [[12, 11], [12], []]),
	],
	programme: [],
	canCome: new Map([['13:42', false]]),
	withdrawals: [],
	phase: 'open',
};

// The same con, whose event team deals out the roster: Second Member said, once put in until 16:00, that the first day
// ends at 14:00 for them; Third Member can from 12:00 on the first day only.
export const DEALT_CON: LoadedConEdition = {
	...OPEN_CON,
	settings: {
		...OPEN_CON.settings,
		team_fills_roster: true,
		signup_closes_at: new Date(Date.now() - DAY).toISOString(),
	},
	canCome: new Map([
		['12:41', true],
		['12:42', true],
		['13:41', true],
		['13:42', false],
	]),
	dayParts: new Map([
		[
			'12:41',
			{
				from: '10:00',
				until: '14:00',
			},
		],
		[
			'13:41',
			{
				from: '12:00',
				until: '18:00',
			},
		],
	]),
	passedNotes: new Map([
		[12, ''],
		[13, 'Ik kom met de trein.'],
	]),
	phase: 'dealing',
};

const meta: Meta<typeof RosterTab> = {
	title: 'Dashboard/Events/RosterTab',
	component: RosterTab,
	// Shared data, not stories: EventPage shows the same request, and "Mijn blokken" the same cons.
	excludeStories: ['ROSTER_REQUEST', 'OPEN_CON', 'DEALT_CON'],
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
