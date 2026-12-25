import { describe, expect, it } from 'vitest';

import type { LoadedPracticalPart } from '@/modules/cons/data/practicalParts';

import { mergeEditionParts } from './mergeEditionParts';

const CONVENTION_PARTS: LoadedPracticalPart[] = [
	{
		id: 1,
		key: '1',
		title: 'Parkeren en ov',
		icon: 'car',
		facts: [
			{
				label: 'Auto',
				value: 'P1',
			},
		],
		updatedAt: '2026-12-04T10:00:00Z',
	},
	{
		id: 2,
		key: '2',
		title: 'Opbouw en afbouw',
		icon: 'clock',
		facts: [
			{
				label: 'Opbouw',
				value: 'Vrijdag 08:00',
			},
		],
		updatedAt: '2026-12-04T10:00:00Z',
	},
];

describe('mergeEditionParts', () => {
	it('keeps the convention\'s parts as they are when the edition holds nothing of its own', () => {
		const parts = mergeEditionParts(CONVENTION_PARTS, []);

		expect(parts.map((part) => [part.key, part.title, part.isHidden, part.isChanged])).toEqual([
			['convention-1', 'Parkeren en ov', false, false],
			['convention-2', 'Opbouw en afbouw', false, false],
		]);
	});

	it('marks a part hidden for the edition and shows the edition\'s lines for a changed one', () => {
		const parts = mergeEditionParts(CONVENTION_PARTS, [
			{
				id: 10,
				conventionPartId: 1,
				isHidden: true,
			},
			{
				id: 11,
				conventionPartId: 2,
				isHidden: false,
				title: 'Opbouw',
				icon: 'clock',
				facts: [
					{
						label: 'Opbouw',
						value: 'Vrijdag 10:00',
					},
				],
			},
		]);

		expect(parts[0]?.isHidden).toBe(true);
		expect(parts[1]).toMatchObject({
			title: 'Opbouw',
			isChanged: true,
			facts: [
				{
					label: 'Opbouw',
					value: 'Vrijdag 10:00',
				},
			],
		});
	});

	it('adds the edition\'s own parts after the convention\'s, with keys that never meet the convention\'s', () => {
		const parts = mergeEditionParts(CONVENTION_PARTS, [
			{
				id: 1,
				isHidden: false,
				title: 'Cosplaywedstrijd',
				icon: 'info',
				facts: [
					{
						label: '',
						value: 'Zaterdag om 14:00',
					},
				],
			},
		]);

		expect(parts.map((part) => part.key)).toEqual(['convention-1', 'convention-2', 'edition-1']);
		expect(parts[2]?.conventionPart).toBeUndefined();
	});
});
