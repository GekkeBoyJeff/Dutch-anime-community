// Tests for planConDays: what a con keeps when its days are picked again, because a mistake puts a programme on the
// wrong day without anyone noticing.

import { describe, expect, it } from 'vitest';

import type { ProgrammePartDraft } from '@/materials/dashboard/events/EditionProgrammeStep/EditionProgrammeStep';

import { moveProgramme, pickConDays } from './planConDays';

const SATURDAY = {
	id: 1,
	day: '2027-12-11',
	opensAt: '09:00',
	closesAt: '01:00',
};
const SUNDAY = {
	id: 2,
	day: '2027-12-12',
	opensAt: '11:00',
	closesAt: '16:00',
};
const WEEKEND = [SATURDAY, SUNDAY];
const LATEST_DAYS = [
	{
		day: '2027-06-12',
		opensAt: '10:00',
		closesAt: '18:00',
	},
	{
		day: '2027-06-13',
		opensAt: '10:00',
		closesAt: '17:00',
	},
];

const buildPart = (title: string, dayIndex: number): ProgrammePartDraft => ({
	key: title,
	dayIndex,
	startsAt: '13:00',
	endsAt: '',
	title,
	place: '',
	isStaffOnly: false,
});
const PARTS = [buildPart('Quiz', 0), buildPart('Nalopen', 1)];
const listParts = (parts: ProgrammePartDraft[]) => parts.map((part) => `${part.title} ${part.dayIndex}`);

describe('pickConDays', () => {
	it('gives every day the hours of last time', () => {
		const days = pickConDays('2027-12-11', '2027-12-13', [], LATEST_DAYS);

		expect(days.map((day) => day.closesAt)).toEqual(['18:00', '17:00', '17:00']);
	});

	it('keeps the days that stay when one comes before them', () => {
		const days = pickConDays('2027-12-10', '2027-12-12', WEEKEND, LATEST_DAYS);

		expect(days).toEqual([
			{
				id: undefined,
				day: '2027-12-10',
				opensAt: '10:00',
				closesAt: '18:00',
			},
			SATURDAY,
			SUNDAY,
		]);
	});

	it('takes the hours along to other dates, as new days', () => {
		const days = pickConDays('2027-12-18', '2027-12-19', WEEKEND, LATEST_DAYS);

		expect(days.map((day) => [day.id, day.opensAt])).toEqual([[undefined, '09:00'], [undefined, '11:00']]);
	});
});

describe('moveProgramme', () => {
	it('keeps every part on its date when a day comes before it', () => {
		const days = pickConDays('2027-12-10', '2027-12-12', WEEKEND, LATEST_DAYS);

		expect(listParts(moveProgramme(PARTS, WEEKEND, days))).toEqual(['Quiz 1', 'Nalopen 2']);
	});

	it('takes the parts of a day that is gone out', () => {
		expect(listParts(moveProgramme(PARTS, WEEKEND, [SUNDAY]))).toEqual(['Nalopen 0']);
	});

	it('moves along when the con moves to other dates', () => {
		const days = pickConDays('2027-12-18', '2027-12-19', WEEKEND, LATEST_DAYS);

		expect(listParts(moveProgramme(PARTS, WEEKEND, days))).toEqual(['Quiz 0', 'Nalopen 1']);
	});
});
