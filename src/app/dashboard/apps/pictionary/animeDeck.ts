// What: the swipe deck of Anime Pictionary: which anime it may show, in which random order, and stepping forward and
// back through it.
// Why: a drawer who gets an anime nobody in the audience knows cannot win the round, and an even pick from the whole
// catalog shows children's ONAs, two-minute commercials and worse on a stage screen. So the deck only holds anime a
// convention crowd recognises, and the well-known and recent ones tend to come first.
// Use: const pool = buildDeckPool(catalog, hintList); let deck = createDeckState(pool); deck = advanceDeck(deck, pool);
// the card on screen is deck.order[deck.position].
//
// The pool: TV, ONA or film (no specials, OVAs or recaps), at least DECK_MIN_POPULARITY AniList users, not Ecchi or
// Hentai, not a sequel less popular than the anime it continues ("Attack on Titan Season 2" is the same drawing as the
// first season), already aired, with a cover, and with hand-picked hints of which at least one has a picture. The order is a weighted shuffle without replacement: well-known
// anime tend to come early, every round still feels different, and nothing repeats until the pool is used up.

import { hasHintPicture } from './buildHints';
import { findAnimeEntry } from './loadAnimeCatalog';
import type { AnimeCatalog, AnimeType, CatalogAnime } from './loadAnimeCatalog';
import type { AnimeHintList } from './loadAnimeHints';

// With 60,000 AniList users as the bar, about 800 anime qualify, of which about 660 have hand-picked hints.
const DECK_MIN_POPULARITY = 60000;

// How much an anime's age counts in the order, newest first: an anime gets the weight of the first row its year
// reaches, and one without a year counts as the oldest. Popularity alone favours the classics, which had the most years
// to gather AniList users, while a convention crowd mostly knows what aired in the last ten years. With these weights
// about three in four of the first 30 cards aired in 2015 or later (popularity alone: three in five), and the first
// card is from before 2010 in 7 in 100 decks (popularity alone: 16).
const DECK_RECENCY: { fromYear: number; weight: number }[] = [
	{
		fromYear: 2015,
		weight: 1,
	},
	{
		fromYear: 2010,
		weight: 0.6,
	},
	{
		fromYear: 2000,
		weight: 0.35,
	},
	{
		fromYear: 0,
		weight: 0.15,
	},
];

const DECK_TYPES = new Set<AnimeType>(['TV', 'ONA', 'MOVIE']);
const EXCLUDED_GENRES = new Set(['Ecchi', 'Hentai']);

// The order always holds this many cards from the current one on: the card on top, the two tilted behind it, and one
// waiting out of sight while its cover loads.
const LOOKAHEAD = 4;
// When the order is topped up, the last this many cards stay out of the start of the new round.
const RECENT_WINDOW = 12;

// Where the deck is: the MAL ids in their order, and the index of the card on screen. Cards before it are the history
// that rewindDeck steps back through.
export type DeckState = {
	order: number[];
	position: number;
};

const isOvershadowedSequel = (anime: CatalogAnime): boolean => {
	if (!anime.prequel) {
		return false;
	}

	return anime.prequel.popularity >= (anime.popularity ?? 0);
};

const hasAired = (anime: CatalogAnime, now: Date): boolean => {
	if (anime.status === 'UPCOMING' || !anime.year) {
		return false;
	}

	return anime.year <= now.getFullYear();
};

const hasExcludedGenre = (anime: CatalogAnime): boolean => anime.genres.some((genre) => EXCLUDED_GENRES.has(genre));

// Whether an anime is well known and safe enough for the deck.
const isDeckWorthy = (anime: CatalogAnime, now: Date): boolean => {
	if (!DECK_TYPES.has(anime.type) || !anime.picture || hasExcludedGenre(anime)) {
		return false;
	}

	if ((anime.popularity ?? 0) < DECK_MIN_POPULARITY || isOvershadowedSequel(anime)) {
		return false;
	}

	return hasAired(anime, now);
};

// The anime the deck may show: well known and safe, and with hand-picked hints of which at least one has a picture, so
// every card swiped to has a hint that points at it and something to draw from. The search still finds the others, and
// an anime that gets a picture in the library joins the deck.
export const buildDeckPool = (catalog: AnimeCatalog, hintList: AnimeHintList): CatalogAnime[] => {
	const now = new Date();
	const animeById = new Map(catalog.data.map((anime) => [anime.mal_id, anime]));
	const hasPictureHint = (anime: CatalogAnime): boolean => {
		const entries = findAnimeEntry(hintList.hints, hintList.aliases, anime, animeById);

		return entries !== null && entries.some(hasHintPicture);
	};

	return catalog.data.filter((anime) => isDeckWorthy(anime, now) && hasPictureHint(anime));
};

const getRecencyWeight = (year: number | null): number => {
	const knownYear = year ?? 0;
	const recency = DECK_RECENCY.find((row) => knownYear >= row.fromYear);

	return recency?.weight ?? 0;
};

// A weighted random order of MAL ids (Efraimidis–Spirakis): every anime gets the key random^(1 / weight), and sorting
// the keys from high to low is a weighted draw without replacement. The weight is popularity times recency.
// `avoidFirst` goes to the back, so a topped-up order never opens with an anime seen a minute ago.
const createDeckOrder = (pool: CatalogAnime[], avoidFirst: number[] = []): number[] => {
	const avoid = new Set(avoidFirst);
	const keyed = pool.map((anime) => {
		const weight = Math.max(anime.popularity ?? 0, 1) * getRecencyWeight(anime.year);

		return {
			id: anime.mal_id,
			key: Math.pow(Math.random(), 1 / weight),
		};
	});
	const ids = keyed.sort((a, b) => b.key - a.key).map((item) => item.id);

	return [...ids.filter((id) => !avoid.has(id)), ...ids.filter((id) => avoid.has(id))];
};

// Makes sure there are LOOKAHEAD cards from the position on, adding a fresh round when the current one runs out.
const ensureLookahead = (state: DeckState, pool: CatalogAnime[]): DeckState => {
	if (state.position + LOOKAHEAD <= state.order.length || pool.length === 0) {
		return state;
	}

	const nextRound = createDeckOrder(pool, state.order.slice(-RECENT_WINDOW));

	return {
		...state,
		order: [...state.order, ...nextRound],
	};
};

export const advanceDeck = (state: DeckState, pool: CatalogAnime[]): DeckState => {
	const nextState: DeckState = {
		...state,
		position: state.position + 1,
	};

	return ensureLookahead(nextState, pool);
};

// The cards from the current one on, each once: a pool smaller than LOOKAHEAD repeats in the order.
export const getStackIds = (state: DeckState): number[] => [...new Set(state.order.slice(state.position, state.position + LOOKAHEAD))];

// One card back; the same object when there is nothing before it.
export const rewindDeck = (state: DeckState): DeckState => {
	if (state.position <= 0) {
		return state;
	}

	return {
		...state,
		position: state.position - 1,
	};
};

export const createDeckState = (pool: CatalogAnime[]): DeckState => ensureLookahead({
	order: createDeckOrder(pool),
	position: 0,
}, pool);
