// Tests for today's rounds of Anime Pictionary (todayRounds.ts): numbering the rounds of a day, a round on paper showing
// the anime's cover, and a new day starting empty. IndexedDB does not exist outside the browser, so idb-keyval is
// replaced by a Map.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { addTodayRound, loadTodayRounds } from './todayRounds';

const storedValues = vi.hoisted(() => new Map<string, unknown>());

vi.mock('idb-keyval', () => ({
	createStore: () => 'store',
	get: async (key: string) => storedValues.get(key),
	update: async (key: string, updater: (value: unknown) => unknown) => {
		storedValues.set(key, updater(storedValues.get(key)));
	},
}));

// A round drawn on paper that ended at `endedAt`, guessed after `guessedAfterSeconds` or not at all (null); the number
// it got is the first of the day's rounds that addTodayRound returns, the new one first.
const endRound = async (title: string, guessedAfterSeconds: number | null, endedAt: string) => {
	const rounds = await addTodayRound({
		malId: 1,
		title,
		guessedAfterSeconds,
		drawing: null,
		picture: `/covers/${title}.jpg`,
		endedAt: new Date(endedAt),
	});

	return rounds[0]?.number;
};

describe('today\'s rounds', () => {
	beforeEach(() => {
		storedValues.clear();
		vi.useFakeTimers({ toFake: ['Date'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('numbers the rounds of the day and loads the last one first', async () => {
		vi.setSystemTime(new Date('2026-12-14T14:00:00+01:00'));

		expect(await endRound('One Piece', 21, '2026-12-14T13:00:00+01:00')).toBe(1);
		expect(await endRound('Death Note', null, '2026-12-14T13:05:00+01:00')).toBe(2);
		expect(await endRound('Pokémon', 9, '2026-12-14T13:10:00+01:00')).toBe(3);

		const rounds = await loadTodayRounds();

		expect(rounds.map((round) => [round.number, round.title, round.guessedAfterSeconds])).toEqual([
			[3, 'Pokémon', 9],
			[2, 'Death Note', null],
			[1, 'One Piece', 21],
		]);
		expect(rounds[0]?.media).toEqual({ src: '/covers/Pokémon.jpg' });
	});

	it('starts empty after midnight in Dutch time, and a new day replaces the day before', async () => {
		vi.setSystemTime(new Date('2026-12-14T23:50:00+01:00'));
		await endRound('One Piece', 21, '2026-12-14T23:30:00+01:00');
		await endRound('Death Note', null, '2026-12-14T23:45:00+01:00');

		vi.setSystemTime(new Date('2026-12-15T00:10:00+01:00'));

		expect(await loadTodayRounds()).toEqual([]);
		expect(await endRound('Pokémon', 9, '2026-12-15T00:05:00+01:00')).toBe(1);
		expect((await loadTodayRounds()).map((round) => [round.number, round.title])).toEqual([[1, 'Pokémon']]);
	});
});
