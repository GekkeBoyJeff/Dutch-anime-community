// Tests for the rules of a hint's text and of an anime's hints (countHintWords, isHintSavable, areHintsSavable), with
// the cases of the pgTAP test of their SQL twins, private.are_pictionary_hint_texts_short() and
// private.are_pictionary_hints_valid() (supabase/tests/pictionary_anime.test.sql), so the page of an anime's hints
// saves exactly what the database takes.

import { describe, expect, it } from 'vitest';

import type { AnimeHint } from '@/modules/pictionary/data/animeHints';

import { areHintsSavable, countHintWords, isHintSavable } from './hintShape';

describe('countHintWords', () => {
	// The table of the pgTAP test, in its order: a text, and how many words it has.
	it.each<[string, number]>([
		['Anya met haar pinda’s', 4],
		['Een twee drie vier vijf zes', 6],
		['Een twee drie vier vijf zes zeven', 7],
		['  Een   twee  ', 2],
		['Een\ttwee\ndrie', 3],
		['Het 3D-manoeuvreertuig van Eren', 4],
		['Een - twee - drie - vier', 7],
	])('counts "%s" as %i words', (text, count) => {
		expect(countHintWords(text)).toBe(count);
	});
});

describe('isHintSavable', () => {
	it.each<[string, AnimeHint, boolean]>([
		[
			'a known kind with a text',
			{
				kind: 'character',
				text: 'Anya met haar pinda’s',
			},
			true,
		],
		[
			'a text without words',
			{
				kind: 'object',
				text: '   ',
			},
			false,
		],
		[
			'a text of 60 characters',
			{
				kind: 'object',
				text: 'a'.repeat(60),
			},
			true,
		],
		[
			'a text of 61 characters',
			{
				kind: 'object',
				text: 'a'.repeat(61),
			},
			false,
		],
		[
			'a text of seven words',
			{
				kind: 'moment',
				text: 'Een twee drie vier vijf zes zeven',
			},
			false,
		],
		[
			'an unknown kind, as a copy on the device may hold',
			{
				kind: 'weapon' as AnimeHint['kind'],
				text: 'Een zwaard',
			},
			false,
		],
	])('%s', (_, hint, isSavable) => {
		expect(isHintSavable(hint)).toBe(isSavable);
	});
});

describe('areHintsSavable', () => {
	const hint: AnimeHint = {
		kind: 'object',
		text: 'Een strohoed',
	};

	it.each<[string, AnimeHint[], boolean]>([
		['no hints', [], false],
		['one hint', [hint], true],
		['three hints', [hint, hint, hint], true],
		['four hints', [hint, hint, hint, hint], false],
		[
			'a hint of seven words among good ones',
			[
				hint,
				{
					kind: 'moment',
					text: 'Een twee drie vier vijf zes zeven',
				},
			],
			false,
		],
	])('%s', (_, hints, isSavable) => {
		expect(areHintsSavable(hints)).toBe(isSavable);
	});
});
