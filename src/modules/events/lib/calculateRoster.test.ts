// Tests for the sums over a con's roster (calculateRoster.ts): the viewer's own request, whether a block falls within
// the part of a day someone can come, someone's day with its stretches and minutes, who is late for a block, the
// viewer's next shift, and whether their day is done.

import { describe, expect, it } from 'vitest';

import type { ConEditionBlock, ConEditionDay, ConEditionSettings, ConEditionWithdrawal, LoadedConEdition } from '@/modules/events/data/conEdition';

import { buildStaffDay, canStandInBlock, findLateInBlock, findNextOwnShift, findOwnRequest, isOwnDayDone } from './calculateRoster';

// A moment on the Saturday of the con, or on the Sunday, in Dutch winter time.
const getSaturdayMoment = (time: string) => new Date(`2027-12-11T${time}:00+01:00`);
const getSundayMoment = (time: string) => new Date(`2027-12-12T${time}:00+01:00`);

const buildBlock = (id: number, startsAt: Date, endsAt: Date, staffIds: number[], dayId = 1): ConEditionBlock => ({
	id,
	dayId,
	startsAt,
	endsAt,
	staffIds,
	hasStarted: false,
	isOver: false,
});

// Saturday from 10:00 to 18:00 in four blocks of two hours, each named by its start. Noor (staff 1, the viewer) stands
// from 10:00 to 12:00 and from 16:00, Daan (staff 2) from 10:00 to 14:00 and from 16:00; nobody from 14:00 to 16:00.
const TEN = buildBlock(11, getSaturdayMoment('10:00'), getSaturdayMoment('12:00'), [1, 2]);
const TWELVE = buildBlock(12, getSaturdayMoment('12:00'), getSaturdayMoment('14:00'), [2]);
const TWO = buildBlock(13, getSaturdayMoment('14:00'), getSaturdayMoment('16:00'), []);
const FOUR = buildBlock(14, getSaturdayMoment('16:00'), getSaturdayMoment('18:00'), [1, 2]);

const SATURDAY: ConEditionDay = {
	id: 1,
	day: '2027-12-11',
	date: getSaturdayMoment('12:00'),
	opensAt: '10:00',
	closesAt: '18:00',
	blocks: [TEN, TWELVE, TWO, FOUR],
};

const SUNDAY: ConEditionDay = {
	id: 2,
	day: '2027-12-12',
	date: getSundayMoment('12:00'),
	opensAt: '10:00',
	closesAt: '12:00',
	blocks: [buildBlock(21, getSundayMoment('10:00'), getSundayMoment('12:00'), [1], 2)],
};

const DAAN = { id: 2, memberId: 102, name: 'Daan', isMe: false };

// The con as these functions read it; the event and the settings hold only what they read.
const EDITION: LoadedConEdition = {
	loaded: {} as LoadedConEdition['loaded'],
	settings: { team_fills_roster: false } as ConEditionSettings,
	days: [SATURDAY, SUNDAY],
	programme: [],
	staff: [{ id: 1, memberId: 101, name: 'Noor', isMe: true }, DAAN],
	canCome: new Map(),
	dayParts: new Map(),
	passedNotes: new Map(),
	lateArrivals: [],
	shiftAsks: [],
	withdrawals: [],
	ownAnswers: [],
	ownPlannedBlockIds: new Set(),
	packing: [],
	packingNights: [],
	phase: 'fixed',
	ownStaffId: 1,
};

const buildRequest = (id: number, staffId: number): ConEditionWithdrawal => ({
	id,
	staff_id: staffId,
	starts_at: getSaturdayMoment('10:00').toISOString(),
	ends_at: getSaturdayMoment('12:00').toISOString(),
	status: 'open',
	reason: null,
	answer: null,
	created_at: getSaturdayMoment('08:00').toISOString(),
	decided_at: null,
	decided_by: null,
});

describe('findOwnRequest', () => {
	it('finds the viewer\'s first request among everyone\'s, and none for someone not on the staff', () => {
		const withdrawals = [buildRequest(1, 2), buildRequest(2, 1), buildRequest(3, 1)];

		expect(findOwnRequest({ ...EDITION, withdrawals })?.id).toBe(2);
		expect(findOwnRequest({ ...EDITION, withdrawals: [buildRequest(1, 2)] })).toBeUndefined();
		expect(findOwnRequest({ ...EDITION, withdrawals, ownStaffId: undefined })).toBeUndefined();
	});
});

describe('canStandInBlock', () => {
	it('lets someone who said nothing, or that they can come, stand in any block', () => {
		expect(canStandInBlock(EDITION, 1, SATURDAY, TEN)).toBe(true);
		expect(canStandInBlock({ ...EDITION, canCome: new Map([['1:1', true]]) }, 1, SATURDAY, TEN)).toBe(true);
	});

	it('keeps someone out on a day they cannot come, even within the part they named', () => {
		const cannot = { ...EDITION, canCome: new Map([['1:1', false]]), dayParts: new Map([['1:1', { from: '10:00', until: '18:00' }]]) };

		expect(canStandInBlock(cannot, 1, SATURDAY, TEN)).toBe(false);
	});

	it('takes a block within the part of the day someone can, up to its edges', () => {
		const from12To16 = { ...EDITION, dayParts: new Map([['1:1', { from: '12:00', until: '16:00' }]]) };

		expect(canStandInBlock(from12To16, 1, SATURDAY, TWELVE)).toBe(true);
		expect(canStandInBlock(from12To16, 1, SATURDAY, TWO)).toBe(true);
		expect(canStandInBlock(from12To16, 1, SATURDAY, TEN)).toBe(false);
		expect(canStandInBlock(from12To16, 1, SATURDAY, FOUR)).toBe(false);
		expect(canStandInBlock(from12To16, 2, SATURDAY, TEN)).toBe(true);
	});

	it('reads a part of the day that ends after midnight as the night after it', () => {
		expect(canStandInBlock({ ...EDITION, dayParts: new Map([['1:1', { from: '16:00', until: '01:00' }]]) }, 1, SATURDAY, FOUR)).toBe(true);
	});
});

describe('buildStaffDay', () => {
	it('joins blocks that follow each other into one stretch, and adds up their minutes', () => {
		expect(buildStaffDay(EDITION, 2, SATURDAY)).toEqual({
			text: '10:00 – 14:00 en 16:00 – 18:00',
			blocks: [TEN, TWELVE, FOUR],
			stretches: [{ startsAt: getSaturdayMoment('10:00'), endsAt: getSaturdayMoment('14:00') }, { startsAt: getSaturdayMoment('16:00'), endsAt: getSaturdayMoment('18:00') }],
			minutes: 360,
		});
	});

	it('counts the minutes of blocks that are not whole hours', () => {
		const blocks = [
			buildBlock(31, getSaturdayMoment('10:00'), getSaturdayMoment('11:30'), [1]),
			buildBlock(32, getSaturdayMoment('11:30'), getSaturdayMoment('12:15'), [1]),
			buildBlock(33, getSaturdayMoment('12:15'), getSaturdayMoment('13:00'), []),
		];
		const staffDay = buildStaffDay(EDITION, 1, { ...SATURDAY, blocks });

		expect(staffDay.text).toBe('10:00 – 12:15');
		expect(staffDay.minutes).toBe(135);
	});

	it('says "Hele dag" for every block of the day', () => {
		const staffDay = buildStaffDay(EDITION, 2, { ...SATURDAY, blocks: [TEN, TWELVE] });

		expect(staffDay.text).toBe('Hele dag');
		expect(staffDay.minutes).toBe(240);
	});

	it('says when someone without a block can come, or "Nog niets"', () => {
		const getDayText = (more: Partial<LoadedConEdition>) => buildStaffDay({ ...EDITION, ...more }, 3, SATURDAY).text;
		const canCome = new Map([['3:1', true]]);
		const dayParts = new Map([['3:1', { from: '09:00', until: '13:00' }]]);
		const fillsRoster = { ...EDITION.settings, team_fills_roster: true };

		expect(getDayText({})).toBe('Nog niets');
		expect(getDayText({ canCome: new Map([['3:1', false]]), dayParts })).toBe('Kan niet');
		expect(getDayText({ dayParts })).toBe('Kan 9:00 – 13:00');
		expect(getDayText({ canCome, settings: fillsRoster })).toBe('Kan de hele dag');
		expect(getDayText({ canCome })).toBe('Nog niets');
		expect(getDayText({ settings: fillsRoster })).toBe('Nog niets');
	});

	it('gives nothing for a day without blocks', () => {
		expect(buildStaffDay(EDITION, 1, { ...SATURDAY, blocks: [] })).toEqual({ text: 'Nog niets', blocks: [], stretches: [], minutes: 0 });
	});
});

describe('findLateInBlock', () => {
	// Daan says he comes at `arrivesAt` to his shift that starts at 10:00.
	const buildLateEdition = (arrivesAt: Date): LoadedConEdition => ({
		...EDITION,
		lateArrivals: [{ staffId: 2, shiftStartsAt: getSaturdayMoment('10:00'), arrivesAt, saidAt: getSaturdayMoment('08:00') }],
	});

	it('names who comes after a block of their stretch starts, for every block they miss the start of', () => {
		expect(findLateInBlock(buildLateEdition(getSaturdayMoment('12:30')), TEN)).toEqual([{ person: DAAN, arrivesAt: getSaturdayMoment('12:30') }]);
		expect(findLateInBlock(buildLateEdition(getSaturdayMoment('12:30')), TWELVE)).toEqual([{ person: DAAN, arrivesAt: getSaturdayMoment('12:30') }]);
		expect(findLateInBlock(buildLateEdition(getSaturdayMoment('11:30')), TWELVE)).toEqual([]);
		expect(findLateInBlock(buildLateEdition(getSaturdayMoment('12:00')), TWELVE)).toEqual([]);
	});

	it('leaves out another stretch of the same person, and a block of a day it cannot find', () => {
		expect(findLateInBlock(buildLateEdition(getSaturdayMoment('17:00')), FOUR)).toEqual([]);
		expect(findLateInBlock(buildLateEdition(getSaturdayMoment('12:30')), { ...TEN, dayId: 9 })).toEqual([]);
	});
});

describe('findNextOwnShift', () => {
	it('gives the viewer\'s stretch that is going on or comes first, over the days, until the last ends', () => {
		expect(findNextOwnShift(EDITION, getSaturdayMoment('09:00'))).toEqual({ day: SATURDAY, startsAt: getSaturdayMoment('10:00'), endsAt: getSaturdayMoment('12:00') });
		expect(findNextOwnShift(EDITION, getSaturdayMoment('11:59'))?.startsAt).toEqual(getSaturdayMoment('10:00'));
		expect(findNextOwnShift(EDITION, getSaturdayMoment('12:00'))?.startsAt).toEqual(getSaturdayMoment('16:00'));
		expect(findNextOwnShift(EDITION, getSaturdayMoment('18:00'))).toEqual({ day: SUNDAY, startsAt: getSundayMoment('10:00'), endsAt: getSundayMoment('12:00') });
		expect(findNextOwnShift(EDITION, getSundayMoment('12:00'))).toBeUndefined();
	});

	it('gives none to someone not on the staff', () => {
		expect(findNextOwnShift({ ...EDITION, ownStaffId: undefined }, getSaturdayMoment('09:00'))).toBeUndefined();
	});
});

describe('isOwnDayDone', () => {
	it('is done once the viewer\'s last stretch of the day has ended', () => {
		expect(isOwnDayDone(EDITION, SATURDAY, getSaturdayMoment('17:59'))).toBe(false);
		expect(isOwnDayDone(EDITION, SATURDAY, getSaturdayMoment('18:00'))).toBe(true);
	});

	it('is never done for a day without own blocks, or for someone not on the staff', () => {
		expect(isOwnDayDone({ ...EDITION, ownStaffId: 2 }, SUNDAY, getSundayMoment('18:00'))).toBe(false);
		expect(isOwnDayDone({ ...EDITION, ownStaffId: undefined }, SATURDAY, getSaturdayMoment('18:00'))).toBe(false);
	});
});
