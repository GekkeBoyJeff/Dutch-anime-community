// What: searches a list of anime, ranked, with room for typos and abbreviations: "aot", "jjk", "dragonball", "narto"
// and "totoro" all find the anime someone means. searchAnime does it in Anime Pictionary's catalog, within the filters;
// searchAnimeTitles in any list of titles.
// Why: at the stand people type abbreviations and typos that a plain substring search misses, and the anime everyone
// knows has to come before an obscure one with almost the same title.
// Use: const { results, otherKindAnime } = searchAnime(catalog, 'aot', filters);
// const found = searchAnimeTitles(titles, 'aot');
//
// How it ranks:
// 1. Once per list, every title and synonym is written plain (lower case, no accents or punctuation), split into
//    words, and also kept without spaces ("dragonball") and as its first letters ("attack on titan" → "aot").
// 2. A strict pass scores the best-matching name of each anime: exact > the same without spaces > starts with > every
//    word starts with > first letters > without spaces from the start of a word. A synonym counts a little less than a
//    real title, so a stray translation cannot beat the anime itself.
// 3. Only when the strict pass finds little, a typo pass lets every word be one or two letters off.
// 4. The rank is the score plus the popularity on a log scale, and a strict match always ranks above a typo match.

import type { AnimeCatalog, AnimeTitle, CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import { matchesAnimeFilters, TYPE_BUCKETS } from '@/modules/pictionary/lib/animeFilters';
import type { AnimeFilters } from '@/modules/pictionary/lib/animeFilters';

// Below this many strict matches, the typo pass runs as well.
const FUZZY_TRIGGER = 6;
// The most results a search shows.
const RESULT_LIMIT = 36;
// When the chosen kind has fewer results than this, the best match of another kind is offered beside them.
const OTHER_KIND_TRIGGER = 6;

const SYNONYM_WEIGHT = 0.85;
// The score of each way a name can match in the strict pass, best first.
const STRICT_SCORES = {
	exact: 100,
	sameWithoutSpaces: 95,
	startsWith: 85,
	everyWordStarts: 70,
	firstLetters: 65,
	withoutSpacesFromAWord: 55,
};
// A typo match scores FUZZY_SCORE_MAX less FUZZY_SCORE_PER_EDIT for every letter off, and never less than
// FUZZY_SCORE_MIN, so it stays below every strict match.
const FUZZY_SCORE_MAX = 40;
const FUZZY_SCORE_PER_EDIT = 8;
const FUZZY_SCORE_MIN = 10;
// log10(popularity) runs from about 0 to 6.2, so popularity adds up to about 31 points: more than the 15 between
// "exact" and "starts with" on purpose. A famous anime that starts with the query ("aot" → Attack on Titan Season 2)
// beats an obscure exact namesake, because that is what people mean. Between two well-known anime the better match
// still wins (Naruto before Naruto Shippuden for "naruto").
const POPULARITY_WEIGHT = 5;

// Matches the accents that NFKD splits off a letter ("é" → "e" + "´").
const ACCENTS = /[\u0300-\u036f]/g;

// The tip when a search finds nothing: the kinds of names the search understands.
export const SEARCH_TIP = 'Probeer de Engelse of de Japanse titel, of een afkorting zoals aot of jjk.';

export type AnimeSearchResult = {
	results: CatalogAnime[];
	// The best match of another kind, only when a search in a narrow kind finds little ("totoro" under "Series").
	otherKindAnime: CatalogAnime | null;
};

// What a search finds without text, or before the catalog is there.
export const EMPTY_SEARCH_RESULT: AnimeSearchResult = {
	results: [],
	otherKindAnime: null,
};

// One title or synonym of an anime, prepared for matching.
type IndexedName = {
	norm: string;
	words: string[];
	// Where each word starts in `compact`, so a match without spaces stays on a word boundary: "gunartonline" must not
	// match "narto".
	wordStarts: number[];
	compact: string;
	acronym: string | null;
	weight: number;
};

type IndexedAnime<TAnime> = {
	anime: TAnime;
	names: IndexedName[];
};

type AnimeSearchIndex<TAnime> = {
	items: IndexedAnime<TAnime>[];
	// Every distinct word of every name: the typo pass looks through these instead of every anime.
	vocabulary: string[];
};

type AnimeSearchQuery = {
	norm: string;
	words: string[];
	compact: string;
};

// A query word with the vocabulary words close enough to it, each with its number of edits.
type FuzzyQueryWord = {
	word: string;
	closeWords: Map<string, number>;
};

type FuzzyAnimeSearchQuery = {
	words: FuzzyQueryWord[];
	maxTotalEdits: number;
};

type RankedAnime<TAnime> = {
	anime: TAnime;
	// 0 for a strict match, 1 for a typo match.
	tier: number;
	rank: number;
};

// Lower case, without accents and punctuation, with single spaces.
const normalizeText = (value: string | null): string => {
	const withoutAccents = (value ?? '').normalize('NFKD').replace(ACCENTS, '');

	return withoutAccents.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
};

const buildIndexedName = (raw: string | null, weight: number): IndexedName | null => {
	const norm = normalizeText(raw);

	if (!norm) {
		return null;
	}

	const words = norm.split(' ');
	const wordStarts: number[] = [];
	let offset = 0;

	for (const word of words) {
		wordStarts.push(offset);
		offset += word.length;
	}

	const initials = words.map((word) => word.charAt(0)).join('');

	return {
		norm,
		words,
		wordStarts,
		compact: words.join(''),
		acronym: words.length > 1 ? initials : null,
		weight,
	};
};

const indexCache = new WeakMap<AnimeTitle[], AnimeSearchIndex<AnimeTitle>>();

const getSearchIndex = <TAnime extends AnimeTitle>(animeList: TAnime[]): AnimeSearchIndex<TAnime> => {
	// The index of a list holds that list's own anime, which the cache's type cannot say.
	const cachedIndex = indexCache.get(animeList) as AnimeSearchIndex<TAnime> | undefined;

	if (cachedIndex) {
		return cachedIndex;
	}

	const items: IndexedAnime<TAnime>[] = [];
	const vocabulary = new Set<string>();

	for (const anime of animeList) {
		const names: IndexedName[] = [];
		const candidates = [
			buildIndexedName(anime.title_english, 1),
			buildIndexedName(anime.title, 1),
			...anime.synonyms.map((synonym) => buildIndexedName(synonym, SYNONYM_WEIGHT)),
		];

		for (const name of candidates) {
			if (!name) {
				continue;
			}

			names.push(name);
			name.words.forEach((word) => vocabulary.add(word));
		}

		items.push({
			anime,
			names,
		});
	}

	const index: AnimeSearchIndex<TAnime> = {
		items,
		vocabulary: Array.from(vocabulary),
	};

	indexCache.set(animeList, index);

	return index;
};

// How many letters a query word may be off: none up to three letters, one at four, two from five.
const getMaxEdits = (word: string): number => {
	if (word.length <= 3) {
		return 0;
	}

	if (word.length === 4) {
		return 1;
	}

	return 2;
};

// The Levenshtein distance (the fewest letters to add, remove or change to turn a into b), row by row. It stops as
// soon as a whole row is past `limit`, because only "close enough" matters.
const getEditDistance = (a: string, b: string, limit: number): number => {
	if (Math.abs(a.length - b.length) > limit) {
		return limit + 1;
	}

	let previousRow = Array.from({ length: b.length + 1 }, (_, index) => index);
	let distance = b.length;

	for (let i = 1; i <= a.length; i++) {
		const currentRow = [i];
		// The neighbouring cells of each new cell: left in this row, above and diagonal in the previous row.
		let left = i;
		let diagonal = i - 1;
		let rowMin = i;

		for (const [j, above] of previousRow.slice(1).entries()) {
			const cost = a[i - 1] === b[j] ? 0 : 1;
			const cell = Math.min(above + 1, left + 1, diagonal + cost);

			currentRow.push(cell);
			rowMin = Math.min(rowMin, cell);
			left = cell;
			diagonal = above;
		}

		if (rowMin > limit) {
			return limit + 1;
		}

		previousRow = currentRow;
		distance = left;
	}

	return distance;
};

const getStrictScore = (name: IndexedName, query: AnimeSearchQuery): number => {
	if (name.norm === query.norm) {
		return STRICT_SCORES.exact;
	}

	if (name.compact === query.compact) {
		return STRICT_SCORES.sameWithoutSpaces;
	}

	if (name.norm.startsWith(query.norm)) {
		return STRICT_SCORES.startsWith;
	}

	const isEveryWordPrefix = query.words.every((queryWord) => name.words.some((word) => word.startsWith(queryWord)));

	if (isEveryWordPrefix) {
		return STRICT_SCORES.everyWordStarts;
	}

	// First letters are a guess ("mha" can be many anime), so they rank below real word matches and below a synonym
	// such as "MHA".
	if (query.compact.length >= 2 && name.acronym === query.compact) {
		return STRICT_SCORES.firstLetters;
	}

	const isCompactMatch = name.wordStarts.some((start) => name.compact.startsWith(query.compact, start));

	if (query.compact.length >= 3 && isCompactMatch) {
		return STRICT_SCORES.withoutSpacesFromAWord;
	}

	return 0;
};

// The vocabulary words within reach of a query word. Looking through the ~50,000 distinct title words once per query
// word is far cheaper than comparing against every word of every anime. A whole word may be the full limit off, a
// start of a word ("narut" → "naruto") only one letter, because a looser start let "ghibli" find "chillin".
const findCloseWords = (vocabulary: string[], queryWord: string): Map<string, number> => {
	const limit = getMaxEdits(queryWord);
	const closeWords = new Map<string, number>();

	if (limit === 0) {
		return closeWords;
	}

	for (const word of vocabulary) {
		if (word.length < queryWord.length - 1) {
			continue;
		}

		let distance = getEditDistance(queryWord, word, limit);

		if (distance > limit && word.length > queryWord.length) {
			const startDistance = getEditDistance(queryWord, word.slice(0, queryWord.length), 1);

			if (startDistance <= 1) {
				distance = startDistance;
			}
		}

		if (distance <= limit) {
			closeWords.set(word, distance);
		}
	}

	return closeWords;
};

const getFuzzyScore = (name: IndexedName, query: FuzzyAnimeSearchQuery): number => {
	let totalEdits = 0;

	for (const { word: queryWord, closeWords } of query.words) {
		let fewestEdits = Infinity;

		for (const word of name.words) {
			if (word === queryWord || word.startsWith(queryWord)) {
				fewestEdits = 0;
				break;
			}

			const edits = closeWords.get(word);

			if (edits !== undefined && edits < fewestEdits) {
				fewestEdits = edits;
			}
		}

		if (fewestEdits === Infinity) {
			return 0;
		}

		totalEdits += fewestEdits;
	}

	if (totalEdits === 0 || totalEdits > query.maxTotalEdits) {
		return 0;
	}

	return Math.max(FUZZY_SCORE_MIN, FUZZY_SCORE_MAX - totalEdits * FUZZY_SCORE_PER_EDIT);
};

const getBestNameScore = <Query>(
	names: IndexedName[],
	query: Query,
	getScore: (name: IndexedName, query: Query) => number,
): number => {
	let bestScore = 0;

	for (const name of names) {
		const score = getScore(name, query) * name.weight;

		if (score > bestScore) {
			bestScore = score;
		}
	}

	return bestScore;
};

const getPopularityBoost = (anime: AnimeTitle): number => Math.log10((anime.popularity ?? 0) + 1) * POPULARITY_WEIGHT;

// Whether an anime may be found at all, such as one within the filters.
type AnimeTest<TAnime> = (anime: TAnime) => boolean;

const rankStrictMatches = <TAnime extends AnimeTitle>(
	index: AnimeSearchIndex<TAnime>,
	query: AnimeSearchQuery,
	mayBeFound: AnimeTest<TAnime>,
): RankedAnime<TAnime>[] => {
	const ranked: RankedAnime<TAnime>[] = [];

	for (const item of index.items) {
		if (!mayBeFound(item.anime)) {
			continue;
		}

		const score = getBestNameScore(item.names, query, getStrictScore);

		if (score > 0) {
			ranked.push({
				anime: item.anime,
				tier: 0,
				rank: score + getPopularityBoost(item.anime),
			});
		}
	}

	return ranked;
};

// The typo pass runs only when the strict pass found (almost) nothing in any kind. If it did find something, a typo
// match must be one letter off and more popular than every strict match: that is what a misspelled famous title looks
// like ("narto" → Naruto), while "totoro" does not drag in obscure "…Tokoro…" OVAs and "ghibli" does not find
// "Chibi Vampire".
const rankFuzzyMatches = <TAnime extends AnimeTitle>(
	index: AnimeSearchIndex<TAnime>,
	query: AnimeSearchQuery,
	mayBeFound: AnimeTest<TAnime>,
	strictMatches: RankedAnime<TAnime>[],
): RankedAnime<TAnime>[] => {
	const hasStrictMatches = strictMatches.length > 0;
	const strictIds = new Set<number>();
	let strictPopularity = 0;

	for (const match of strictMatches) {
		strictIds.add(match.anime.mal_id);
		strictPopularity = Math.max(strictPopularity, match.anime.popularity ?? 0);
	}

	const fuzzyQuery: FuzzyAnimeSearchQuery = {
		words: query.words.map((word) => ({
			word,
			closeWords: findCloseWords(index.vocabulary, word),
		})),
		maxTotalEdits: hasStrictMatches ? 1 : Infinity,
	};
	const ranked: RankedAnime<TAnime>[] = [];

	for (const item of index.items) {
		if (strictIds.has(item.anime.mal_id) || !mayBeFound(item.anime)) {
			continue;
		}

		if (hasStrictMatches && (item.anime.popularity ?? 0) <= strictPopularity) {
			continue;
		}

		const score = getBestNameScore(item.names, fuzzyQuery, getFuzzyScore);

		if (score > 0) {
			ranked.push({
				anime: item.anime,
				tier: 1,
				rank: score + getPopularityBoost(item.anime),
			});
		}
	}

	return ranked;
};

// Strict matches always rank above typo matches; popularity only orders within each, so a famous anime one typo away
// never pushes out the exact title someone typed.
const rankByText = <TAnime extends AnimeTitle>(animeList: TAnime[], text: string, mayBeFound: AnimeTest<TAnime>): RankedAnime<TAnime>[] => {
	const norm = normalizeText(text);

	if (!norm) {
		return [];
	}

	const index = getSearchIndex(animeList);
	const query: AnimeSearchQuery = {
		norm,
		words: norm.split(' '),
		compact: norm.replace(/ /g, ''),
	};
	const strictMatches = rankStrictMatches(index, query, mayBeFound);
	const fuzzyMatches = strictMatches.length < FUZZY_TRIGGER ? rankFuzzyMatches(index, query, mayBeFound, strictMatches) : [];
	const ranked = [...strictMatches, ...fuzzyMatches];

	return ranked.sort((a, b) => a.tier - b.tier || b.rank - a.rank);
};

// Searches a list of titles for what was typed, abbreviations and typos included, the best match first; without text it
// finds nothing.
export const searchAnimeTitles = <TAnime extends AnimeTitle>(titles: TAnime[], text: string): TAnime[] => (
	rankByText(titles, text, () => true).slice(0, RESULT_LIMIT).map((match) => match.anime)
);

// The same in the catalog, within the filters.
export const searchAnime = (catalog: AnimeCatalog, text: string, filters: AnimeFilters): AnimeSearchResult => {
	const allowedTypes = new Set(TYPE_BUCKETS[filters.typeBucket].types);
	const anyKindFilters: AnimeFilters = {
		...filters,
		typeBucket: 'all',
	};
	// Ranked once over every kind, then split: the chosen kind becomes the results, the best of the others
	// otherKindAnime.
	const ranked = rankByText(catalog.data, text, (anime) => matchesAnimeFilters(anime, anyKindFilters));
	const inBucket = ranked.filter((match) => allowedTypes.has(match.anime.type));
	const otherTypes = ranked.filter((match) => !allowedTypes.has(match.anime.type));

	// When the chosen kind has only typo guesses and another kind has the exact title ("totoro" under "Series"), the
	// guesses are noise: show none, and let otherKindAnime point at the real one.
	const hasStrictInBucket = inBucket.some((match) => match.tier === 0);
	const hasStrictElsewhere = otherTypes.some((match) => match.tier === 0);
	const usable = hasStrictInBucket || !hasStrictElsewhere ? inBucket : [];
	const results = usable.slice(0, RESULT_LIMIT).map((match) => match.anime);
	const isThin = results.length < OTHER_KIND_TRIGGER && filters.typeBucket !== 'all';
	const [bestOther] = otherTypes;

	return {
		results,
		otherKindAnime: isThin && bestOther ? bestOther.anime : null,
	};
};
