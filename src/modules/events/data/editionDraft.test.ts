// Tests for findEditionChanges: what the steps send of a con that was changed, because what is missing or too much there
// throws away a roster or a programme without anyone noticing.

import { describe, expect, it } from 'vitest';

import type { Tables } from '@/types/database.types';

import { EMPTY_CON_DRAFT, findEditionChanges } from './editionDraft';
import type { SavedEdition } from './editionDraft';
import { EMPTY_EVENT_DRAFT } from './eventDraft';

const buildDay = (day: string) => ({
	day,
	opensAt: '10:00',
	closesAt: '18:00',
});
const QUIZ = {
	key: 'quiz',
	id: 7,
	dayIndex: 0,
	startsAt: '13:00',
	endsAt: '14:00',
	title: 'Quiz',
	place: '',
	isStaffOnly: false,
};
// A con of two days with one part on the first and two on the staff, one without an account.
const SAVED: SavedEdition = {
	event: { id: 3 } as Tables<'events'>,
	draft: EMPTY_EVENT_DRAFT,
	conDraft: {
		...EMPTY_CON_DRAFT,
		days: [buildDay('2027-12-11'), buildDay('2027-12-12')],
		staff: [
			{
				id: 21,
				memberId: 1,
				name: 'Name Surname',
			},
			{
				id: 22,
				name: 'Friend Surname',
			},
		],
	},
	programme: [QUIZ],
	partIds: [7],
	signupCount: 0,
};
const NOTHING = {
	settings: {},
	days: [],
	removed_days: [],
	added_staff: [],
	removed_staff: [],
};

describe('findEditionChanges', () => {
	it('sends nothing of what nobody changed', () => {
		expect(findEditionChanges(SAVED, SAVED)).toEqual(NOTHING);
	});

	it('moves a part along in its own row when the con goes to other dates', () => {
		const changes = findEditionChanges({
			...SAVED,
			conDraft: {
				...SAVED.conDraft,
				days: [buildDay('2027-12-18'), buildDay('2027-12-19')],
			},
		}, SAVED);

		expect(changes.removed_days).toEqual(['2027-12-11', '2027-12-12']);
		expect(changes.changed_parts).toMatchObject([
			{
				id: 7,
				day: '2027-12-18',
			},
		]);
		expect(changes.removed_parts).toEqual([]);
	});

	it('sends a day only when its hours changed', () => {
		const changes = findEditionChanges({
			...SAVED,
			conDraft: {
				...SAVED.conDraft,
				days: [
					buildDay('2027-12-11'),
					{
						...buildDay('2027-12-12'),
						closesAt: '16:00',
					},
				],
			},
		}, SAVED);

		expect(changes).toEqual({
			...NOTHING,
			days: [
				{
					day: '2027-12-12',
					opens_at: '10:00',
					closes_at: '16:00',
				},
			],
		});
	});

	it('keeps the row of someone who was taken out and put back', () => {
		const changes = findEditionChanges({
			...SAVED,
			conDraft: {
				...SAVED.conDraft,
				staff: [
					{ name: 'Friend Surname' },
					{
						memberId: 2,
						name: 'Second Surname',
					},
				],
			},
		}, SAVED);

		expect(changes.removed_staff).toEqual([21]);
		expect(changes.added_staff).toEqual([
			{
				member_id: 2,
				name: null,
			},
		]);
	});

	it('gives a part on every day one of its own for each day once the programme changes', () => {
		const everyDay = {
			...SAVED,
			programme: [0, 1].map((dayIndex) => ({
				...QUIZ,
				id: undefined,
				dayIndex,
			})),
		};

		expect(findEditionChanges(everyDay, everyDay)).toEqual(NOTHING);
		expect(findEditionChanges({
			...everyDay,
			programme: everyDay.programme.slice(1),
		}, everyDay)).toMatchObject({
			added_parts: [{ day: '2027-12-12' }],
			removed_parts: [7],
		});
	});
});
