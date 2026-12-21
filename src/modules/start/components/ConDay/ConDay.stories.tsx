// Storybook stories for ConDay: "Start" on a con day for someone on the staff whose shift is on now, with their shift
// and today as a calendar (Default); half an hour before it starts, with "Ik ben later" (BeforeShift), and once they said
// so (Later), which the event team sees too (EventTeamLater); asked to
// fill an open place (Asked); the same at a con that is an edition of a convention, with "Goed om te weten" under
// the shift (AtConvention); the same day for the event team, with their own shift, what to arrange and the day (EventTeam), and half an hour before
// the shift of who made the con, whom nobody has to tell (EventTeamBeforeShift); the end of the viewer's day, with their shift that is over and what goes home (DayDone); and a con whose event team has not sent the
// roster it deals out, so there is no day to see (RosterNotSent). On a con
// of two days, the viewer's day done with something to take home tonight (DayDoneNight), and for the event team the first
// day closed, with who takes what home (EventTeamClosed). The con day is today, so the times are counted from
// the moment the story opens, its blocks on whole hours.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { getDutchDay, getDutchTime } from '@/lib/formatDates';
import type { ConEditionDay, LoadedConEdition, ShiftAsk } from '@/modules/events/data/conEdition';
import type { LoadedEvent } from '@/modules/events/data/events';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';

import ConDay from './ConDay';

const NOW = Date.now();
// The whole hour the blocks are counted from.
const HOUR_NOW = Math.floor(NOW / MILLISECONDS_PER_HOUR) * MILLISECONDS_PER_HOUR;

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
		starts_at: new Date(NOW - 4 * MILLISECONDS_PER_HOUR).toISOString(),
		ends_at: new Date(NOW + 4 * MILLISECONDS_PER_HOUR).toISOString(),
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
		created_by: 2,
	},
	startsAt: new Date(NOW - 4 * MILLISECONDS_PER_HOUR),
	endsAt: new Date(NOW + 4 * MILLISECONDS_PER_HOUR),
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
			startsAt: new Date(HOUR_NOW - 3 * MILLISECONDS_PER_HOUR),
			endsAt: new Date(HOUR_NOW - MILLISECONDS_PER_HOUR),
			staffIds: [12, 13],
			hasStarted: true,
			isOver: true,
		},
		{
			id: 302,
			dayId: 31,
			startsAt: new Date(HOUR_NOW - MILLISECONDS_PER_HOUR),
			endsAt: new Date(HOUR_NOW + MILLISECONDS_PER_HOUR),
			staffIds: [11, 12],
			hasStarted: true,
			isOver: false,
		},
		{
			id: 303,
			dayId: 31,
			startsAt: new Date(HOUR_NOW + MILLISECONDS_PER_HOUR),
			endsAt: new Date(HOUR_NOW + 3 * MILLISECONDS_PER_HOUR),
			staffIds: [13],
			hasStarted: false,
			isOver: false,
		},
	],
};

// The viewer's shift: the block on now.
export const OWN_SHIFT: OwnShift = {
	day: TODAY_DAY,
	startsAt: new Date(HOUR_NOW - MILLISECONDS_PER_HOUR),
	endsAt: new Date(HOUR_NOW + MILLISECONDS_PER_HOUR),
};

// The event team asks three people whether they can stand in the last block of today, which is a person short.
export const STAY_ASK: ShiftAsk = {
	id: 81,
	blockId: 303,
	askedBy: 1,
	askedAt: new Date(HOUR_NOW),
	askedCount: 3,
	answers: [
		{
			staffId: 11,
			isRead: false,
		},
	],
};

// The same day with the viewer only in the block that is over: their day is done.
export const DONE_DAY: ConEditionDay = {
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
		team_fills_roster: false,
		roster_sent_at: null,
	},
	days: [TODAY_DAY],
	programme: [
		{
			id: 61,
			event_id: 3,
			day: TODAY_DAY.day,
			is_staff_only: false,
			starts_at: `${getDutchTime(new Date(HOUR_NOW + MILLISECONDS_PER_HOUR))}:00`,
			duration_minutes: 45,
			title: 'Anime Music Quiz',
			note: 'Bij de stand',
			host_member_id: null,
		},
	],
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
	dayParts: new Map(),
	lateArrivals: [],
	shiftAsks: [],
	passedNotes: new Map(),
	withdrawals: [],
	ownAnswers: [],
	ownPlannedBlockIds: new Set(),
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
	packingNights: [],
	phase: 'on_the_day',
	ownStaffId: 11,
};

const DAY = 24 * MILLISECONDS_PER_HOUR;

// The same con with a second day tomorrow, on which the viewer stands at the stand again.
export const TWO_DAY_CON: LoadedConEdition = {
	...CON_TODAY,
	days: [
		TODAY_DAY,
		{
			...TODAY_DAY,
			id: TODAY_DAY.id + 1,
			day: getDutchDay(new Date(NOW + DAY)),
			date: new Date(TODAY_DAY.date.getTime() + DAY),
			blocks: TODAY_DAY.blocks.map((block) => ({
				...block,
				id: block.id + 100,
				dayId: TODAY_DAY.id + 1,
				startsAt: new Date(block.startsAt.getTime() + DAY),
				endsAt: new Date(block.endsAt.getTime() + DAY),
				hasStarted: false,
				isOver: false,
			})),
		},
	],
};

const meta: Meta<typeof ConDay> = {
	title: 'Dashboard/Start/ConDay',
	component: ConDay,
	// The con, its day and the viewer's shift are shared data, not stories: the other stories of Start show the same con.
	excludeStories: ['CON_EVENT', 'TODAY_DAY', 'OWN_SHIFT', 'CON_TODAY', 'TWO_DAY_CON', 'STAY_ASK', 'DONE_DAY', 'LATE_CON', 'NIGHT_CON'],
	parameters: {
		layout: 'padded',
		// "Mee naar huis" saves a tick by itself, so it needs the dashboard's query cache.
		dashboard: true,
		docs: {
			description: {
				component: '"Start" on a con day under the greeting: for someone on the con\'s staff their shift with who stands with them, then the day as a calendar; once their day is done, the shift that is over with what goes home, and the next one. The event team sees what to arrange today, then the day.',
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

// Half an hour before the viewer's shift starts.
const BEFORE_SHIFT = new Date(OWN_SHIFT.startsAt.getTime() - MILLISECONDS_PER_HOUR / 2);

// The viewer and Third Member both said they come half an hour later.
export const LATE_CON: LoadedConEdition = {
	...CON_TODAY,
	lateArrivals: [
		{
			staffId: 11,
			shiftStartsAt: OWN_SHIFT.startsAt,
			arrivesAt: new Date(OWN_SHIFT.startsAt.getTime() + MILLISECONDS_PER_HOUR / 2),
			saidAt: new Date(OWN_SHIFT.startsAt.getTime() - MILLISECONDS_PER_HOUR),
		},
		{
			staffId: 13,
			shiftStartsAt: new Date(HOUR_NOW + MILLISECONDS_PER_HOUR),
			arrivesAt: new Date(HOUR_NOW + 1.5 * MILLISECONDS_PER_HOUR),
			saidAt: new Date(HOUR_NOW),
		},
	],
};

export const BeforeShift: Story = {
	args: {
		now: BEFORE_SHIFT,
	},
};

export const Later: Story = {
	args: {
		edition: LATE_CON,
		now: BEFORE_SHIFT,
	},
};

export const EventTeamLater: Story = {
	args: {
		edition: LATE_CON,
		canEditEvents: true,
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

export const EventTeam: Story = {
	args: {
		canEditEvents: true,
	},
};

export const EventTeamBeforeShift: Story = {
	args: {
		edition: {
			...CON_TODAY,
			loaded: {
				...CON_EVENT,
				event: {
					...CON_EVENT.event,
					created_by: 1,
				},
			},
		},
		canEditEvents: true,
		now: BEFORE_SHIFT,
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

export const RosterNotSent: Story = {
	args: {
		edition: {
			...CON_TODAY,
			settings: {
				...CON_TODAY.settings,
				team_fills_roster: true,
			},
			days: [
				{
					...TODAY_DAY,
					blocks: [],
				},
			],
			phase: 'dealing',
		},
	},
};

// What goes home tonight: the viewer takes Second Member's thing.
export const NIGHT_CON: LoadedConEdition = {
	...TWO_DAY_CON,
	packingNights: [
		{
			item_id: 53,
			day_id: DONE_DAY.id,
			staff_id: 11,
		},
	],
};

export const DayDoneNight: Story = {
	args: {
		edition: NIGHT_CON,
		today: DONE_DAY,
	},
};

export const EventTeamClosed: Story = {
	args: {
		edition: TWO_DAY_CON,
		canEditEvents: true,
		now: new Date(HOUR_NOW + 4 * MILLISECONDS_PER_HOUR),
	},
};
