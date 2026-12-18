// Tests for calculateConDay: the night after a con's day counts with that day, also around midnight and the change to
// winter time.

import { describe, expect, it } from 'vitest';

import { countBlocksInDay, countMinutesUntil, findConDayOn, getConDayHours, getConDayMoment, hasConDayHours } from './calculateConDay';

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
