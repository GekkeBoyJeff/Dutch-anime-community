// Tests for today's rounds of Anime Pictionary (todayRounds.ts): each round kept with the number it got when its time
// started, the last one first, a round on paper showing the anime's cover, a round without a card named after it
// ended, and a new day in Dutch time starting empty, so the game numbers its first round 1. IndexedDB does not exist
// outside the browser, so idb-keyval is replaced by a Map.

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OWN_IDEA_TITLE } from '@/modules/pictionary/lib/savedRound';

import { addTodayRound, loadTodayRounds, nameTodayRound } from './todayRounds';
import type { EndedRound } from './todayRounds';

const storedValues = vi.hoisted(() => new Map<string, unknown>());

vi.mock('idb-keyval', () => ({
	createStore: () => 'store',
	get: async (key: string) => storedValues.get(key),
	update: async (key: string, updater: (value: unknown) => unknown) => {
		storedValues.set(key, updater(storedValues.get(key)));
	},
}));

// Round `number` of the day as it ended at `endedAt`, the anime `title` with its cover, guessed after
// `guessedAfterSeconds` or not at all (null); what the device does not keep is left empty.
const makeEndedRound = (number: number, title: string, guessedAfterSeconds: number | null, endedAt: string): EndedRound => ({
	number,
	isOwnIdea: false,
	malId: 1,
	title,
	picture: `/covers/${title}.jpg`,
	drawnHints: [],
	guessedAfterSeconds,
	drawnSeconds: 0,
	isTimeUp: false,
	endedAt: new Date(endedAt),
});

// Round `number` of the day, drawn on paper, that ended at `endedAt`, guessed after `guessedAfterSeconds` or not at all
// (null). Returns the day's rounds as addTodayRound gives them, the new one first, each as its number and title.
const endRound = async (number: number, title: string, guessedAfterSeconds: number | null, endedAt: string) => {
	const rounds = await addTodayRound({
		round: makeEndedRound(number, title, guessedAfterSeconds, endedAt),
		drawing: null,
	});

	return rounds.map((round) => [round.number, round.title]);
};

describe('today\'s rounds', () => {
	beforeEach(() => {
		storedValues.clear();
	});

	it('keeps each round with the number it got and loads the last one first', async () => {
		expect(await endRound(1, 'One Piece', 21, '2026-12-14T13:00:00+01:00')).toEqual([[1, 'One Piece']]);
		expect(await endRound(2, 'Death Note', null, '2026-12-14T13:05:00+01:00')).toEqual([
			[2, 'Death Note'],
			[1, 'One Piece'],
		]);
		await endRound(3, 'Pokémon', 9, '2026-12-14T13:10:00+01:00');

		const rounds = await loadTodayRounds('2026-12-14');

		expect(rounds.map((round) => [round.number, round.title, round.guessedAfterSeconds])).toEqual([
			[3, 'Pokémon', 9],
			[2, 'Death Note', null],
			[1, 'One Piece', 21],
		]);
		expect(rounds[0]?.media).toEqual({ src: '/covers/Pokémon.jpg' });
	});

	it('keeps a round without a card as "Zelf bedacht" until the player names its anime', async () => {
		await endRound(1, 'One Piece', 21, '2026-12-14T13:00:00+01:00');
		await addTodayRound({
			round: {
				...makeEndedRound(2, OWN_IDEA_TITLE, null, '2026-12-14T13:05:00+01:00'),
				isOwnIdea: true,
				malId: null,
				picture: null,
			},
			drawing: null,
		});

		expect((await loadTodayRounds('2026-12-14'))[0]).toEqual({
			number: 2,
			title: OWN_IDEA_TITLE,
			guessedAfterSeconds: null,
			media: undefined,
		});

		const rounds = await nameTodayRound({
			...makeEndedRound(2, 'Death Note', null, '2026-12-14T13:05:00+01:00'),
			isOwnIdea: true,
			malId: 1535,
		});

		expect(rounds.map((round) => [round.number, round.title, round.media?.src])).toEqual([
			[2, 'Death Note', '/covers/Death Note.jpg'],
			[1, 'One Piece', '/covers/One Piece.jpg'],
		]);
		expect(await loadTodayRounds('2026-12-14')).toEqual(rounds);
	});

	it('starts a new day empty after midnight in Dutch time, so its first round is round 1, which replaces the day before', async () => {
		await endRound(1, 'One Piece', 21, '2026-12-14T23:30:00+01:00');
		await endRound(2, 'Death Note', null, '2026-12-14T23:45:00+01:00');

		expect(await loadTodayRounds('2026-12-15')).toEqual([]);

		// Five past midnight in the Netherlands is still the 14th in UTC.
		expect(await endRound(1, 'Pokémon', 9, '2026-12-15T00:05:00+01:00')).toEqual([[1, 'Pokémon']]);
		expect(await loadTodayRounds('2026-12-14')).toEqual([]);
		expect((await loadTodayRounds('2026-12-15')).map((round) => [round.number, round.title])).toEqual([[1, 'Pokémon']]);
	});
});
