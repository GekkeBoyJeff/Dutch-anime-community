// Tests for where a member stands (getStanding.ts): which warns count, as give_warn() in the database counts them
// (until their end date, unless revoked or merged into a red one), and the pill that says it.

import { describe, expect, it } from 'vitest';

import { getStanding, getStandingTag, isCounting } from './getStanding';
import type { CountedWarn } from './getStanding';

const NOW = new Date('2027-03-01T12:00:00+01:00');

// A warn that counts until 2099, so it also counts on the real clock, which getStanding reads itself.
const YELLOW: CountedWarn = { colour: 'yellow', counts_until: '2099-06-01T12:00:00+02:00', merged_into: null, revoked_at: null };

const RED: CountedWarn = { ...YELLOW, colour: 'red' };

describe('isCounting', () => {
	it('counts a warn until its end date, and no longer at that moment', () => {
		expect(isCounting(YELLOW, NOW)).toBe(true);
		expect(isCounting({ ...YELLOW, counts_until: '2027-03-01T12:00:00.001+01:00' }, NOW)).toBe(true);
		expect(isCounting({ ...YELLOW, counts_until: '2027-03-01T12:00:00+01:00' }, NOW)).toBe(false);
	});

	it('no longer counts a warn that was revoked or merged into a red one', () => {
		expect(isCounting({ ...YELLOW, revoked_at: '2027-02-01T12:00:00+01:00' }, NOW)).toBe(false);
		expect(isCounting({ ...YELLOW, merged_into: 7 }, NOW)).toBe(false);
	});

	it('counts a member\'s own warn, which comes without revoked_at', () => {
		expect(isCounting({ colour: 'red', counts_until: YELLOW.counts_until, merged_into: null }, NOW)).toBe(true);
	});
});

describe('getStanding', () => {
	it('counts the yellow and the red warns that count now, and passes on the ban', () => {
		const ended = { ...YELLOW, counts_until: '2000-01-01T12:00:00+01:00' };

		expect(getStanding([YELLOW, RED, RED, ended, { ...RED, merged_into: 7 }], true)).toEqual({ yellow: 1, red: 2, isBanned: true });
	});

	it('counts nothing without warns', () => {
		expect(getStanding([], false)).toEqual({ yellow: 0, red: 0, isBanned: false });
	});
});

describe('getStandingTag', () => {
	const buildStanding = (yellow: number, red: number, isBanned = false) => ({ yellow, red, isBanned });

	it('says banned before any warn', () => {
		expect(getStandingTag(buildStanding(1, 2, true))).toEqual({ value: 'Gebannen', tone: 'red' });
	});

	it('names red and yellow warns in red, and yellow ones alone in yellow', () => {
		expect(getStandingTag(buildStanding(0, 1))).toEqual({ value: '1 rode warn', tone: 'red' });
		expect(getStandingTag(buildStanding(0, 2))).toEqual({ value: '2 rode warns', tone: 'red' });
		expect(getStandingTag(buildStanding(1, 0))).toEqual({ value: '1 gele warn', tone: 'yellow' });
		// What it says today: "warn" after two yellow ones, where red ones get "warns".
		expect(getStandingTag(buildStanding(2, 1))).toEqual({ value: '1 rode en 2 gele warn', tone: 'red' });
		expect(getStandingTag(buildStanding(2, 0))).toEqual({ value: '2 gele warn', tone: 'yellow' });
	});

	it('says all is well in the words of the screen', () => {
		expect(getStandingTag(buildStanding(0, 0))).toEqual({ value: 'In orde', tone: 'good' });
		expect(getStandingTag(buildStanding(0, 0), 'Alles in orde')).toEqual({ value: 'Alles in orde', tone: 'good' });
	});
});
