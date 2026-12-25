// Tests for the search of Anime Pictionary (searchAnime.ts): which kind of match ranks above which, how many letters
// off a typo may be, when the typo pass runs, and what the search offers of another kind than the one chosen.

import { describe, expect, it } from 'vitest';

import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeFilters } from '@/modules/pictionary/lib/animeFilters';

import { searchAnime, searchAnimeTitles } from './searchAnime';

// A series of 2020 with only a title, nobody tracking it, and what a test gives it on top.
const buildAnime = (malId: number, title: string, more: Partial<CatalogAnime> = {}): CatalogAnime => ({
	mal_id: malId,
	title,
	title_english: null,
	synonyms: [],
	type: 'TV',
	year: 2020,
	popularity: null,
	episodes: 12,
	status: 'FINISHED',
	season: null,
	picture: null,
	color: null,
	genres: [],
	prequel: null,
	...more,
});

// `count` anime "<name> 1", "<name> 2" …, from MAL id `firstId` on.
const buildNumberedAnime = (name: string, count: number, firstId: number, more: Partial<CatalogAnime> = {}) => (
	Array.from({ length: count }, (_, index) => buildAnime(firstId + index, `${name} ${index + 1}`, more))
);

// The titles found for a text, best first.
const findTitles = (list: CatalogAnime[], text: string) => searchAnimeTitles(list, text).map((found) => found.title);

const SERIES: AnimeFilters = { typeBucket: 'series', season: null, genres: [] };

describe('searchAnimeTitles', () => {
	it('finds nothing without words', () => {
		const list = [buildAnime(1, 'Naruto')];

		expect(findTitles(list, '')).toEqual([]);
		expect(findTitles(list, ' ?! ')).toEqual([]);
	});

	it('reads titles and what is typed without capitals, accents and punctuation', () => {
		expect(findTitles([buildAnime(1, 'Pokémon')], 'POKEMON!!')).toEqual(['Pokémon']);
		expect(findTitles([buildAnime(1, 'Re:Zero kara')], 're zero')).toEqual(['Re:Zero kara']);
		expect(findTitles([buildAnime(1, 'Shingeki no Kyojin', { title_english: 'Attack on Titan' })], 'attack on titan')).toEqual(['Shingeki no Kyojin']);
	});

	it('ranks the same name, then the same without spaces, the start of it, every word started, and the name without spaces from a word', () => {
		const list = [
			buildAnime(1, 'The Dragonball Story'),
			buildAnime(2, 'Super Dragon Balls'),
			buildAnime(3, 'Dragon Ball Z'),
			buildAnime(4, 'DragonBall'),
			buildAnime(5, 'Dragon Ball'),
			buildAnime(6, 'Dragon Quest'),
		];

		expect(findTitles(list, 'dragon ball')).toEqual(['Dragon Ball', 'DragonBall', 'Dragon Ball Z', 'Super Dragon Balls', 'The Dragonball Story']);
	});

	it('takes first letters below a synonym, and a synonym a little below a title', () => {
		const list = [
			buildAnime(1, 'Shingeki no Kyojin', { title_english: 'Attack on Titan' }),
			buildAnime(2, 'Zeta', { synonyms: ['AoT'] }),
			buildAnime(3, 'AoT'),
		];

		expect(findTitles(list, 'aot')).toEqual(['AoT', 'Zeta', 'Shingeki no Kyojin']);
	});

	it('ranks first letters between every word started and the name without spaces from a word', () => {
		const list = [
			buildAnime(1, 'The Ab Cd'),
			buildAnime(2, 'Alpha Bravo Charlie'),
			buildAnime(3, 'The Abcde'),
		];

		expect(findTitles(list, 'abc')).toEqual(['The Abcde', 'Alpha Bravo Charlie', 'The Ab Cd']);
	});

	it('lets 2000 trackers lift a name that starts with the words over the same name, and 500 not', () => {
		expect(findTitles([buildAnime(1, 'Bleach'), buildAnime(2, 'Bleach Movie', { popularity: 2000 })], 'bleach')).toEqual(['Bleach Movie', 'Bleach']);
		expect(findTitles([buildAnime(1, 'Bleach'), buildAnime(2, 'Bleach Movie', { popularity: 500 })], 'bleach')).toEqual(['Bleach', 'Bleach Movie']);
	});

	it('matches a name without spaces only from the start of a word', () => {
		const list = [buildAnime(1, 'The Gun Art')];

		expect(findTitles(list, 'gunart')).toEqual(['The Gun Art']);
		expect(findTitles(list, 'unart')).toEqual([]);
	});

	it('takes a name without spaces from three letters on', () => {
		const list = [buildAnime(1, 'A Bc D')];

		expect(findTitles(list, 'abc')).toEqual(['A Bc D']);
		expect(findTitles(list, 'ab')).toEqual([]);
	});

	it('lets a famous anime that starts with the words pass an obscure one with the same name, but not a well-known one', () => {
		expect(findTitles([
			buildAnime(1, 'Naruto', { popularity: 10 }),
			buildAnime(2, 'Naruto Shippuden', { popularity: 1_000_000 }),
		], 'naruto')).toEqual(['Naruto Shippuden', 'Naruto']);
		expect(findTitles([
			buildAnime(1, 'Naruto Shippuden', { popularity: 400_000 }),
			buildAnime(2, 'Naruto', { popularity: 500_000 }),
		], 'naruto')).toEqual(['Naruto', 'Naruto Shippuden']);
	});

	it('lets a word of four letters be one letter off, a longer one two, and a shorter one none', () => {
		expect(findTitles([buildAnime(1, 'Ran')], 'ron')).toEqual([]);
		expect(findTitles([buildAnime(1, 'Mars')], 'mers')).toEqual(['Mars']);
		expect(findTitles([buildAnime(1, 'Mars')], 'mees')).toEqual([]);
		expect(findTitles([buildAnime(1, 'Bleach')], 'bliah')).toEqual(['Bleach']);
		expect(findTitles([buildAnime(1, 'Bleach')], 'blxxh')).toEqual([]);
	});

	it('lets the start of a longer word be one letter off, and no more', () => {
		expect(findTitles([buildAnime(1, 'Naruto')], 'naeu')).toEqual(['Naruto']);
		expect(findTitles([buildAnime(1, 'Chillin')], 'ghibli')).toEqual([]);
	});

	it('takes a word one letter shorter than the typed one, and not two', () => {
		expect(findTitles([buildAnime(1, 'Bleac')], 'bleach')).toEqual(['Bleac']);
		expect(findTitles([buildAnime(1, 'Blea')], 'bleach')).toEqual([]);
	});

	it('needs every typed word in the name, the letters off counted together', () => {
		const list = [buildAnime(1, 'Attack on Titan')];

		expect(findTitles(list, 'atack on tit')).toEqual(['Attack on Titan']);
		expect(findTitles(list, 'atack on mars')).toEqual([]);
		expect(findTitles([buildAnime(1, 'Bleach Naruto Gintama')], 'bxeaxh nxrutx gintxma')).toEqual(['Bleach Naruto Gintama']);
	});

	it('ranks a typo with fewer letters off first', () => {
		expect(findTitles([buildAnime(1, 'Kenan'), buildAnime(2, 'Kanan')], 'kanon')).toEqual(['Kanan', 'Kenan']);
	});

	it('next to the names it found, adds only a one-letter typo of a more popular anime, and puts it below them', () => {
		const list = [
			buildAnime(1, 'Barato', { popularity: 9000 }),
			buildAnime(2, 'Buruto', { popularity: 1000 }),
			buildAnime(3, 'Baruto', { popularity: 5000 }),
			buildAnime(4, 'Boruto', { popularity: 1000 }),
		];

		expect(findTitles(list, 'boruto')).toEqual(['Boruto', 'Baruto']);
		expect(findTitles([buildAnime(1, 'Gunark', { popularity: 1_000_000 }), buildAnime(2, 'The Gun Art')], 'gunart')).toEqual(['The Gun Art', 'Gunark']);
	});

	it('looks for typos only while it found fewer than six names', () => {
		const typo = buildAnime(100, 'Baruto', { popularity: 5000 });

		expect(findTitles([...buildNumberedAnime('Boruto', 5, 1, { popularity: 1000 }), typo], 'boruto')).toHaveLength(6);
		expect(findTitles([...buildNumberedAnime('Boruto', 6, 1, { popularity: 1000 }), typo], 'boruto')).not.toContain('Baruto');
	});

	it('shows at most 36', () => {
		expect(findTitles(buildNumberedAnime('Kaiju', 36, 1), 'kaiju')).toHaveLength(36);
		expect(findTitles(buildNumberedAnime('Kaiju', 37, 1), 'kaiju')).toHaveLength(36);
	});
});

describe('searchAnime', () => {
	const MOVIE = buildAnime(1, 'Tonari no Totoro', { title_english: 'My Neighbor Totoro', type: 'MOVIE', popularity: 300_000 });
	// A series one letter off "totoro", better known than the film.
	const GUESS = buildAnime(2, 'Totoru', { popularity: 500_000, genres: ['Comedy'] });

	it('finds nothing without words', () => {
		expect(searchAnime({ data: [MOVIE] }, '', SERIES)).toEqual({ results: [], otherKindAnime: null });
	});

	it('shows no guesses in the kind chosen when another kind has the name, and offers that one', () => {
		expect(searchAnime({ data: [MOVIE, GUESS] }, 'totoro', SERIES)).toEqual({ results: [], otherKindAnime: MOVIE });
	});

	it('shows the guesses when no kind has the name, and when the kind chosen has it too', () => {
		const series = buildAnime(3, 'Totoro Daily', { popularity: 10 });

		expect(searchAnime({ data: [GUESS] }, 'totoro', SERIES)).toEqual({ results: [GUESS], otherKindAnime: null });
		expect(searchAnime({ data: [MOVIE, GUESS, series] }, 'totoro', SERIES)).toEqual({ results: [series, GUESS], otherKindAnime: MOVIE });
	});

	it('offers nothing of another kind under "Alles", nor once the kind chosen has six', () => {
		expect(searchAnime({ data: [MOVIE, GUESS] }, 'totoro', { ...SERIES, typeBucket: 'all' })).toEqual({ results: [MOVIE, GUESS], otherKindAnime: null });
		expect(searchAnime({ data: [MOVIE, ...buildNumberedAnime('Totoro', 5, 10)] }, 'totoro', SERIES).otherKindAnime).toBe(MOVIE);
		expect(searchAnime({ data: [MOVIE, ...buildNumberedAnime('Totoro', 6, 10)] }, 'totoro', SERIES).otherKindAnime).toBeNull();
	});

	it('keeps the season and the genres for every kind, for a typo too', () => {
		const outsideGenre = buildAnime(3, 'Totorp', { popularity: 600_000 });

		expect(searchAnime({ data: [MOVIE, GUESS, outsideGenre] }, 'totoro', { ...SERIES, genres: ['Comedy'] })).toEqual({ results: [GUESS], otherKindAnime: null });
	});

	it('shows at most 36 of the kind chosen', () => {
		expect(searchAnime({ data: buildNumberedAnime('Kaiju', 37, 1) }, 'kaiju', SERIES).results).toHaveLength(36);
	});
});
