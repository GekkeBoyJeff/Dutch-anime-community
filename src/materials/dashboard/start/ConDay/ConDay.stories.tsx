// Storybook stories for ConDay: "Start" on a con day for someone on the staff whose shift is on now, with the con on
// top, "Jouw shift" and today's roster (Default); the same at a con that is an edition of a convention, with "Goed om te
// weten" under the shift (AtConvention); the same day for the event team, with the numbers, what to arrange and the plan
// of the day (EventTeam); and the end of the viewer's day, with what goes home and what they did (DayDone).
// The con day is today, so the times are counted from the moment the story opens.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import type { ConEditionDay, LoadedConEdition } from '@/data/events/conEdition';
import type { LoadedEvent } from '@/data/events/events';
import type { OwnShift } from '@/lib/events/calculateRoster';
import { getDutchDay } from '@/lib/formatDates';

import ConDay from './ConDay';

const HOUR = 60 * 60 * 1000;
const NOW = Date.now();

// Today as the database writes a day ("2026-12-11").
const TODAY = getDutchDay(new Date(NOW));

// The con of today as the events list loads it: published, one day, with its staff counted.
export const CON_EVENT: LoadedEvent = {
	event: {
		id: 3,
		name: 'Animecon',
		slug: 'animecon',
		kind: 'con',
		status: 'published',
		starts_at: new Date(NOW - 4 * HOUR).toISOString(),
		ends_at: new Date(NOW + 4 * HOUR).toISOString(),
		is_weekly: false,
		place: 'Den Haag',
		photo_path: null,
		short_description: 'De DAC-stand op Animecon.',
		description: null,
		signup_limit: null,
		has_waitlist: false,
		contribution: null,
		contribution_cents: null,
		age_note: null,
		bring_along: null,
		created_at: '2026-09-01T12:00:00Z',
		created_by: 1,
	},
	startsAt: new Date(NOW - 4 * HOUR),
	endsAt: new Date(NOW + 4 * HOUR),
	isPast: false,
	signedUp: 0,
	waiting: 0,
	offered: 0,
	isFull: false,
	ownMemberId: 1,
	isOwnStaff: true,
	conCounts: {
		staff: 3,
		gaps: 1,
		isRosterComplete: false,
	},
};

// Today's three blocks: one that is over, one on now and one to come. The viewer (staff 11) stands in the one on now.
export const TODAY_DAY: ConEditionDay = {
	id: 31,
	day: TODAY,
	date: new Date(NOW),
	opensAt: '10:00',
	closesAt: '18:00',
	blocks: [
		{
			id: 301,
			dayId: 31,
			startsAt: new Date(NOW - 3 * HOUR),
			endsAt: new Date(NOW - HOUR),
			staffIds: [12, 13],
			hasStarted: true,
			isOver: true,
		},
		{
			id: 302,
			dayId: 31,
			startsAt: new Date(NOW - HOUR),
			endsAt: new Date(NOW + HOUR),
			staffIds: [11, 12],
			hasStarted: true,
			isOver: false,
		},
		{
			id: 303,
			dayId: 31,
			startsAt: new Date(NOW + HOUR),
			endsAt: new Date(NOW + 3 * HOUR),
			staffIds: [13],
			hasStarted: false,
			isOver: false,
		},
	],
};

// The viewer's shift: the block on now.
export const OWN_SHIFT: OwnShift = {
	day: TODAY_DAY,
	startsAt: new Date(NOW - HOUR),
	endsAt: new Date(NOW + HOUR),
};

// The same day with the viewer only in the block that is over: their day is done.
const DONE_DAY: ConEditionDay = {
	...TODAY_DAY,
	blocks: TODAY_DAY.blocks.map((block) => ({
		...block,
		staffIds: block.id === 301 ? [11, 12] : [12, 13],
	})),
};

// The con of today as loadConEdition() gives it: its settings, the day, its staff with the viewer, and what they bring.
export const CON_TODAY: LoadedConEdition = {
	loaded: CON_EVENT,
	settings: {
		event_id: 3,
		convention_id: null,
		block_minutes: 120,
		min_per_block: 2,
		max_per_block: 4,
		needs_con_ticket: false,
		setup_at: null,
		signup_closes_at: null,
		staff_entrance: 'hal 2, deur C',
		stand: 'B12',
		ticket_url: null,
	},
	days: [TODAY_DAY],
	staff: [
		{
			id: 11,
			memberId: 1,
			name: 'Name Surname',
			handle: '@namesurname',
			rank: 'oyabun',
			isMe: true,
		},
		{
			id: 12,
			memberId: 2,
			name: 'Second Member',
			handle: '@secondmember',
			rank: 'stand_staff',
			isMe: false,
		},
		{
			id: 13,
			memberId: 3,
			name: 'Third Member',
			handle: '@thirdmember',
			rank: 'stand_staff',
			isMe: false,
		},
	],
	canCome: new Map(),
	withdrawals: [],
	packing: [
		{
			id: 51,
			event_id: 3,
			name: 'Kaartlezer',
			staff_id: 11,
			is_packed: true,
			is_taken_home: false,
		},
		{
			id: 52,
			event_id: 3,
			name: 'Verlengsnoer',
			staff_id: 11,
			is_packed: true,
			is_taken_home: true,
		},
		{
			id: 53,
			event_id: 3,
			name: 'Tafelkleed',
			staff_id: 12,
			is_packed: false,
			is_taken_home: false,
		},
	],
	phase: 'on_the_day',
	ownStaffId: 11,
};

const meta: Meta<typeof ConDay> = {
	title: 'Dashboard/Start/ConDay',
	component: ConDay,
	// The con, its day and the viewer's shift are shared data, not stories: the other stories of Start show the same con.
	excludeStories: ['CON_EVENT', 'TODAY_DAY', 'OWN_SHIFT', 'CON_TODAY'],
	parameters: {
		layout: 'padded',
		// "Mee naar huis" saves a tick by itself, so it needs the dashboard's query cache.
		dashboard: true,
		docs: {
			description: {
				component: '"Start" on a con day, for someone on the con\'s staff: the shift is the page. On top the con and how far the day is; under it the viewer\'s shift and today\'s roster, or for the event team the numbers, what to arrange and the plan of the day. Once the viewer\'s own day is done: what goes home with them and what they did.',
			},
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		edition: CON_TODAY,
		today: TODAY_DAY,
		scans: {
			scanned: 214,
			firstTime: 37,
			scannedByMe: 18,
			firstTimeByMe: 4,
		},
		canEditEvents: false,
		isPhone: false,
		now: new Date(NOW),
	},
};

export default meta;

type Story = StoryObj<typeof ConDay>;

export const Default: Story = {};

export const AtConvention: Story = {
	args: {
		edition: {
			...CON_TODAY,
			settings: {
				...CON_TODAY.settings,
				convention_id: 1,
			},
		},
	},
};

export const EventTeam: Story = {
	args: {
		canEditEvents: true,
	},
};

export const DayDone: Story = {
	args: {
		edition: {
			...CON_TODAY,
			days: [DONE_DAY],
		},
		today: DONE_DAY,
	},
};
