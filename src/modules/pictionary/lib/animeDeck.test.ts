// Tests for the swipe deck of Anime Pictionary (animeDeck.ts): which anime it may show, the order popularity and age
// give them, a new round that does not open with a card seen a minute ago, and stepping forward and back.

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint, AnimeHintList } from '@/modules/pictionary/data/animeHints';

import { advanceDeck, buildDeckPool, createDeckState, getCardNumber, getStackIds, isDeckWorthy, isInDeck, rewindDeck } from './animeDeck';

const NOW = new Date('2027-06-01T12:00:00+02:00');

// A series of 2020 with a cover that 1000 people track, and what a test gives it on top.
const buildAnime = (malId: number, more: Partial<CatalogAnime> = {}): CatalogAnime => ({
	mal_id: malId,
	title: `Anime ${malId}`,
	title_english: null,
	synonyms: [],
	type: 'TV',
	year: 2020,
	popularity: 1000,
	episodes: 12,
	status: 'FINISHED',
	season: null,
	picture: '/covers/anime.jpg',
	color: null,
	genres: [],
	prequel: null,
	...more,
});

const HINT: AnimeHint = { kind: 'character', text: 'De held met zijn zwaard' };

// The hint list with `count` hints for each of these MAL ids.
const buildHintList = (malIds: number[], count = 3): AnimeHintList => ({
	hints: Object.fromEntries(malIds.map((malId) => [String(malId), Array.from({ length: count }, () => HINT)])),
	aliases: {},
});

// Math.random gives these numbers one by one, then 0.5. Every anime of a new order takes one, in the order of the pool.
const setRandomNumbers = (numbers: number[]) => {
	vi.spyOn(Math, 'random').mockImplementation(() => numbers.shift() ?? 0.5);
};

afterEach(() => {
	vi.restoreAllMocks();
});

describe('isDeckWorthy', () => {
	it('takes a series, a web series and a film with a cover that aired, and no extras', () => {
		for (const type of ['TV', 'ONA', 'MOVIE'] as const) {
			expect(isDeckWorthy(buildAnime(1, { type }), NOW)).toBe(true);
		}

		for (const type of ['OVA', 'SPECIAL'] as const) {
			expect(isDeckWorthy(buildAnime(1, { type }), NOW)).toBe(false);
		}
	});

	it('leaves out an anime without a cover, and Ecchi', () => {
		expect(isDeckWorthy(buildAnime(1, { picture: null }), NOW)).toBe(false);
		expect(isDeckWorthy(buildAnime(1, { genres: ['Comedy', 'Ecchi'] }), NOW)).toBe(false);
	});

	it('leaves out a sequel that is not better known than what it continues', () => {
		expect(isDeckWorthy(buildAnime(2, { prequel: { mal_id: 1, popularity: 1000 } }), NOW)).toBe(false);
		expect(isDeckWorthy(buildAnime(2, { prequel: { mal_id: 1, popularity: 999 } }), NOW)).toBe(true);
		expect(isDeckWorthy(buildAnime(2, { popularity: null, prequel: { mal_id: 1, popularity: 0 } }), NOW)).toBe(false);
	});

	it('takes an anime of this year, and none still to come or without a year', () => {
		expect(isDeckWorthy(buildAnime(1, { year: 2027 }), NOW)).toBe(true);
		expect(isDeckWorthy(buildAnime(1, { year: 2028 }), NOW)).toBe(false);
		expect(isDeckWorthy(buildAnime(1, { year: null }), NOW)).toBe(false);
		expect(isDeckWorthy(buildAnime(1, { status: 'UPCOMING' }), NOW)).toBe(false);
	});
});

describe('isInDeck and buildDeckPool', () => {
	it('deals an anime fit for the deck once it has all three hints', () => {
		const withHints = buildAnime(1);
		const extra = buildAnime(2, { type: 'OVA' });
		const animeById = new Map([[1, withHints], [2, extra]]);

		expect(isInDeck(withHints, buildHintList([1]), animeById, NOW)).toBe(true);
		expect(isInDeck(withHints, buildHintList([1], 2), animeById, NOW)).toBe(false);
		expect(isInDeck(extra, buildHintList([2]), animeById, NOW)).toBe(false);
	});

	it('builds the pool on today\'s date, of the anime with all their hints', () => {
		const withHints = buildAnime(1);

		expect(buildDeckPool({ data: [withHints, buildAnime(2), buildAnime(3, { year: 2099 })] }, buildHintList([1, 3]))).toEqual([withHints]);
	});
});

describe('createDeckState', () => {
	it('with the same luck for each, puts the anime in the order of popularity times age, newest first', () => {
		setRandomNumbers([]);
		const pool = [
			buildAnime(1, { year: 1990, popularity: 1 }),
			buildAnime(2, { year: 2020, popularity: 0 }),
			buildAnime(3, { year: null, popularity: 300 }),
			buildAnime(4, { year: 1999, popularity: 380 }),
			buildAnime(5, { year: 2000, popularity: 200 }),
			buildAnime(6, { year: 2009, popularity: 230 }),
			buildAnime(7, { year: 2010, popularity: 140 }),
			buildAnime(8, { year: 2014, popularity: 150 }),
			buildAnime(9, { year: 2015, popularity: 100 }),
		];

		expect(createDeckState(pool)).toEqual({ order: [9, 8, 7, 6, 5, 4, 3, 2, 1], position: 0 });
	});

	it('holds four cards from the first on, a small pool once more', () => {
		setRandomNumbers([]);

		expect(createDeckState([buildAnime(1), buildAnime(2, { popularity: 500 }), buildAnime(3, { popularity: 100 })]).order).toEqual([1, 2, 3, 1, 2, 3]);
		expect(createDeckState([buildAnime(1), buildAnime(2), buildAnime(3), buildAnime(4)]).order).toHaveLength(4);
		expect(createDeckState([])).toEqual({ order: [], position: 0 });
	});
});

describe('advanceDeck', () => {
	it('starts a new round when fewer than four cards are left, with the cards of the last twelve at its back', () => {
		const pool = Array.from({ length: 13 }, (_, index) => buildAnime(index + 1));
		// The first round deals 1 to 13; the second would deal 13 to 1.
		const firstLuck = pool.map((_, index) => (13 - index) / 14);
		const secondLuck = pool.map((_, index) => (index + 1) / 14);

		setRandomNumbers([...firstLuck, ...secondLuck]);
		let deck = createDeckState(pool);

		expect(deck.order).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);

		for (let step = 0; step < 9; step += 1) {
			deck = advanceDeck(deck, pool);
		}

		expect(deck.order).toHaveLength(13);

		deck = advanceDeck(deck, pool);

		expect(deck.position).toBe(10);
		expect(deck.order.slice(13)).toEqual([1, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
	});

	it('only steps on with an empty pool', () => {
		expect(advanceDeck({ order: [], position: 0 }, [])).toEqual({ order: [], position: 1 });
	});
});

describe('getStackIds, getCardNumber and rewindDeck', () => {
	const POOL = [buildAnime(1), buildAnime(2), buildAnime(3), buildAnime(4)];

	it('stacks the next four cards, each once', () => {
		expect(getStackIds({ order: [5, 6, 7, 8, 9], position: 1 })).toEqual([6, 7, 8, 9]);
		expect(getStackIds({ order: [1, 2, 1, 2], position: 0 })).toEqual([1, 2]);
	});

	it('counts the card within its round through the pool, and 0 without a pool', () => {
		expect(getCardNumber({ order: [], position: 0 }, POOL)).toBe(1);
		expect(getCardNumber({ order: [], position: 3 }, POOL)).toBe(4);
		expect(getCardNumber({ order: [], position: 5 }, POOL)).toBe(2);
		expect(getCardNumber({ order: [], position: 0 }, [])).toBe(0);
	});

	it('steps one card back, and stays on the first', () => {
		const first = { order: [1, 2, 3, 4], position: 0 };

		expect(rewindDeck(first)).toBe(first);
		expect(rewindDeck({ ...first, position: 2 })).toEqual({ ...first, position: 1 });
	});
});
