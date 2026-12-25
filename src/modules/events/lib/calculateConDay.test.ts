// Tests for calculateConDay: the night after a con's day counts with that day, also around midnight and the change to
// winter time.

import { describe, expect, it } from 'vitest';

import { countBlocksInDay, countMinutesUntil, findConDayOn, findNextConDay, getBlockHours, getConDayHours, getConDayMoment, hasConDayHours, isTomorrow } from './calculateConDay';

const SATURDAY = {
	day: '2027-12-11',
	opensAt: '10:00',
	closesAt: '01:00',
};
const SUNDAY = {
	day: '2027-12-12',
	opensAt: '10:00',
	closesAt: '17:00',
};

describe('getConDayHours', () => {
	it('closes a day in the night after it', () => {
		expect(getConDayHours(SATURDAY).closesAt).toEqual(new Date('2027-12-12T01:00:00+01:00'));
	});

	it('closes a day in the afternoon on the day itself', () => {
		expect(getConDayHours(SUNDAY).closesAt).toEqual(new Date('2027-12-12T17:00:00+01:00'));
	});

	it('follows the clock over the change to winter time', () => {
		const { opensAt, closesAt } = getConDayHours({
			day: '2027-10-30',
			opensAt: '10:00',
			closesAt: '05:00',
		});

		expect(opensAt).toEqual(new Date('2027-10-30T10:00:00+02:00'));
		expect(closesAt).toEqual(new Date('2027-10-31T05:00:00+01:00'));
	});
});

describe('hasConDayHours', () => {
	it('takes a day into the night and refuses one that closes by mistake before it opens', () => {
		expect(hasConDayHours(SATURDAY)).toBe(true);
		expect(hasConDayHours({
			...SATURDAY,
			closesAt: '08:00',
		})).toBe(false);
	});
});

describe('getConDayMoment', () => {
	it('puts a time before six in the night after the day', () => {
		expect(getConDayMoment('2027-12-11', '00:30')).toEqual(new Date('2027-12-12T00:30:00+01:00'));
		expect(getConDayMoment('2027-12-11', '09:00')).toEqual(new Date('2027-12-11T09:00:00+01:00'));
	});
});

describe('findConDayOn', () => {
	const days = [SATURDAY, SUNDAY];

	it('keeps the day on after midnight until it closes', () => {
		expect(findConDayOn(days, new Date('2027-12-12T00:30:00+01:00'))).toBe(SATURDAY);
		expect(findConDayOn(days, new Date('2027-12-12T01:00:00+01:00'))).toBe(SUNDAY);
	});

	it('has no day on before the con and after it', () => {
		expect(findConDayOn(days, new Date('2027-12-10T23:00:00+01:00'))).toBeUndefined();
		expect(findConDayOn(days, new Date('2027-12-13T00:30:00+01:00'))).toBeUndefined();
	});
});

describe('countBlocksInDay', () => {
	it('counts a shorter block at the end, also in the night', () => {
		expect(countBlocksInDay(SATURDAY, 120)).toBe(8);
		expect(countBlocksInDay(SUNDAY, 120)).toBe(4);
	});
});

describe('countMinutesUntil', () => {
	it('counts on past midnight', () => {
		expect(countMinutesUntil('13:00', '13:30')).toBe(30);
		expect(countMinutesUntil('23:30', '00:30')).toBe(60);
	});
});

describe('getBlockHours', () => {
	const block = (startsAt: string, endsAt: string) => ({
		id: 1,
		dayId: 1,
		startsAt: new Date(startsAt),
		endsAt: new Date(endsAt),
		staffIds: [],
		hasStarted: false,
		isOver: false,
	});

	it('opens with the first block and closes with the last', () => {
		const hours = getBlockHours({
			...SUNDAY,
			id: 1,
			date: new Date('2027-12-12T12:00:00+01:00'),
			blocks: [block('2027-12-12T10:00:00+01:00', '2027-12-12T12:00:00+01:00'), block('2027-12-12T12:00:00+01:00', '2027-12-12T13:30:00+01:00')],
		});

		expect(hours.opensAt).toEqual(new Date('2027-12-12T10:00:00+01:00'));
		expect(hours.closesAt).toEqual(new Date('2027-12-12T13:30:00+01:00'));
	});

	it('has no hours while the day has no blocks', () => {
		expect(getBlockHours({
			...SUNDAY,
			id: 1,
			date: new Date('2027-12-12T12:00:00+01:00'),
			blocks: [],
		})).toEqual({
			opensAt: undefined,
			closesAt: undefined,
		});
	});
});

describe('findNextConDay', () => {
	const MONDAY = {
		...SUNDAY,
		day: '2027-12-13',
	};

	it('gives the next day of the con, also after a day without the con', () => {
		expect(findNextConDay([SATURDAY, SUNDAY], SATURDAY)).toBe(SUNDAY);
		expect(findNextConDay([SATURDAY, MONDAY], SATURDAY)).toBe(MONDAY);
	});

	it('has no next day on the last day', () => {
		expect(findNextConDay([SATURDAY, SUNDAY], SUNDAY)).toBeUndefined();
	});
});

describe('isTomorrow', () => {
	it('calls only the next date tomorrow', () => {
		expect(isTomorrow(SATURDAY, SUNDAY)).toBe(true);
		expect(isTomorrow(SATURDAY, {
			...SUNDAY,
			day: '2027-12-13',
		})).toBe(false);
	});

	it('counts one day over the change to winter time and to summer time', () => {
		expect(isTomorrow({
			...SATURDAY,
			day: '2027-10-31',
		}, {
			...SUNDAY,
			day: '2027-11-01',
		})).toBe(true);
		expect(isTomorrow({
			...SATURDAY,
			day: '2027-03-28',
		}, {
			...SUNDAY,
			day: '2027-03-29',
		})).toBe(true);
	});
});
