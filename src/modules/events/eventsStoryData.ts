import { http, HttpResponse } from 'msw/http';

import { MILLISECONDS_PER_HOUR } from '@/lib/durations';
import { getDutchDay, getDutchTime, parseDutchDateTime } from '@/lib/formatDates';
import { demoImage } from '@/materials/materialsStoryData';
import type { ConEditionDay, ConEditionStaff, LoadedConEdition, ShiftAsk } from '@/modules/events/data/conEdition';
import { EMPTY_CON_DRAFT } from '@/modules/events/data/editionDraft';
import type { EditionDraft, NewEditionStart } from '@/modules/events/data/editionDraft';
import { EMPTY_EVENT_DRAFT } from '@/modules/events/data/eventDraft';
import type { LoadedEvent, SignUpPerson } from '@/modules/events/data/events';
import type { ConDayTimes } from '@/modules/events/lib/calculateConDay';
import type { OwnShift } from '@/modules/events/lib/calculateRoster';
import type { Tables } from '@/types/database.types';

export const NOW = Date.now();
// The whole hour the blocks are counted from.
export const HOUR_NOW = Math.floor(NOW / MILLISECONDS_PER_HOUR) * MILLISECONDS_PER_HOUR;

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

// A weekend of a con; its Saturday runs into the night. The steps of "Programma" and "Nieuwe editie" show the same days.
export const EDITION_DAYS: ConDayTimes[] = [
	{
		day: '2027-12-11',
		opensAt: '10:00',
		closesAt: '01:00',
	},
	{
		day: '2027-12-12',
		opensAt: '10:00',
		closesAt: '17:00',
	},
];

// A con of a convention, filled in. The steps "Naam en foto" and "Rooster" show the same con.
export const EDITION: EditionDraft = {
	draft: {
		...EMPTY_EVENT_DRAFT,
		kind: 'con',
		name: 'Animecon Winter 2027',
		shortDescription: 'De DAC-stand op Animecon.',
		place: 'Den Haag',
	},
	conDraft: {
		...EMPTY_CON_DRAFT,
		convention_id: 1,
		days: EDITION_DAYS,
		staff: [
			{
				memberId: 1,
				name: 'Name Surname',
			},
			{ name: 'Friend Surname' },
		],
		signup_closes_at: '2027-12-07T23:59:00+01:00',
		stand: 'B12',
		staff_entrance: 'Hal 2',
	},
	programme: [
		{
			key: 'quiz',
			dayIndex: 1,
			startsAt: '15:00',
			endsAt: '15:45',
			title: 'Quiz',
			place: 'Zaal 3',
			isStaffOnly: false,
		},
	],
};

// The convention it is an edition of; there was no edition before.
export const EDITION_START: NewEditionStart = {
	convention: {
		id: 1,
		name: 'Animecon',
		place: 'Den Haag',
		shortName: 'AC',
		colour: 'plum',
		picture: { previewUrl: demoImage.src },
	},
};

// The events list, as the events table gives it (every column): a weekly evening that shows at its next time, so it
// stays to come, and a meetup far ahead for the same reason, which asks € 3 at the door. Neither is a con, so no staff
// or roster is asked for, and neither has a photo, so no picture is asked from storage. `as const` keeps each kind and
// status as the word it is, so a story can take the meetup as an event row. A post's settings and the sign-up card
// answer with them too.
export const EVENTS = [
	{
		id: 1,
		name: 'Gamenight',
		slug: 'gamenight',
		kind: 'online',
		status: 'published',
		starts_at: '2026-01-07T20:30:00+01:00',
		ends_at: '2026-01-07T23:00:00+01:00',
		is_weekly: true,
		place: 'Discord',
		photo_path: null,
		short_description: 'Samen spelen in de voice-kanalen.',
		description: null,
		signup_limit: null,
		has_waitlist: false,
		contribution: null,
		contribution_cents: null,
		age_note: null,
		bring_along: null,
		created_at: '2025-12-01T12:00:00Z',
		created_by: 2,
	},
	{
		id: 2,
		name: 'Meetup Utrecht',
		slug: 'meetup-utrecht',
		kind: 'meetup',
		status: 'published',
		starts_at: '2099-03-14T13:00:00+01:00',
		ends_at: '2099-03-14T18:00:00+01:00',
		is_weekly: false,
		place: 'Utrecht Centraal',
		photo_path: null,
		short_description: 'Een middag anime-quiz en bordspellen.',
		description: null,
		signup_limit: 2,
		has_waitlist: true,
		contribution: 'aan de deur',
		contribution_cents: 300,
		age_note: null,
		bring_along: null,
		created_at: '2026-11-20T12:00:00Z',
		created_by: 2,
	},
] as const;

// The programme of the meetup, in order of time, as the programme_items table gives it: one part hosted by Second
// Member, two without a host.
export const PROGRAMME: Tables<'programme_items'>[] = [
	{
		id: 81,
		event_id: 2,
		day: null,
		is_staff_only: false,
		starts_at: '13:00:00',
		duration_minutes: 60,
		title: 'Kennismaken',
		note: 'Bij de ingang',
		host_member_id: null,
	},
	{
		id: 82,
		event_id: 2,
		day: null,
		is_staff_only: false,
		starts_at: '14:00:00',
		duration_minutes: 90,
		title: 'Anime-quiz',
		note: null,
		host_member_id: 2,
	},
	{
		id: 83,
		event_id: 2,
		day: null,
		is_staff_only: false,
		starts_at: '15:30:00',
		duration_minutes: 90,
		title: 'Bordspellen',
		note: 'Neem er gerust een mee',
		host_member_id: null,
	},
];

// The names of the hosts, by member id, as event_people() gives them to the event's page.
export const HOST_NAMES = new Map([[2, 'Second Member']]);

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
// account stand nowhere yet, and one block is a person short.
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

const [, MEETUP_ROW] = EVENTS;

// The meetup of the events list far ahead, with room for twelve and a contribution at the door, as the events list
// loads it: 7 spots taken, and the viewer (member 1) not on its list yet.
export const MEETUP: LoadedEvent = {
	event: {
		...MEETUP_ROW,
		signup_limit: 12,
	},
	startsAt: new Date(MEETUP_ROW.starts_at),
	endsAt: new Date(MEETUP_ROW.ends_at),
	isPast: false,
	signedUp: 7,
	waiting: 0,
	offered: 0,
	isFull: false,
	ownMemberId: 1,
	isOwnStaff: false,
};

// Everyone on the meetup's list in the order they signed up, as the event's loader gives them: three with a spot, a
// spot offered to the first who waited, and two still waiting, the viewer (member 1) second.
export const MEETUP_PEOPLE: SignUpPerson[] = [
	{
		id: 2,
		name: 'Second Member',
		rank: 'event_manager',
		status: 'signed_up',
		since: '2026-11-21T10:00:00Z',
	},
	{
		id: 3,
		name: 'Third Member',
		rank: 'stand_staff',
		status: 'signed_up',
		since: '2026-11-21T11:00:00Z',
	},
	{
		id: 4,
		name: 'Fourth Member',
		rank: 'member',
		status: 'signed_up',
		since: '2026-11-21T12:00:00Z',
	},
	{
		id: 6,
		name: 'Sixth Member',
		rank: 'member',
		status: 'offered',
		since: '2026-11-22T09:00:00Z',
	},
	{
		id: 5,
		name: 'Fifth Member',
		rank: 'member',
		status: 'waitlist',
		since: '2026-11-23T09:00:00Z',
	},
	{
		id: 1,
		name: 'Name Surname',
		rank: 'oyabun',
		status: 'waitlist',
		since: '2026-11-23T20:00:00Z',
	},
];

// The members search_hosts() finds for any search of two letters or more, as "Staff toevoegen" and the host of a
// programme part ask it.
export const HOST_SEARCH_ANSWERS = [
	http.post('*/rest/v1/rpc/search_hosts', () => HttpResponse.json([
		{
			member_id: 2,
			name: 'Second Member',
			avatar_url: null,
			handle: 'secondmember',
			rank: 'stand_staff',
		},
		{
			member_id: 4,
			name: 'Fourth Member',
			avatar_url: null,
			handle: 'fourthmember',
			rank: 'member',
		},
	])),
];
