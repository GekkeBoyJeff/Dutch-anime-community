// What: the swipe deck of Anime Pictionary: which anime it may show, in which random order, and stepping forward and
// back through it.
// Why: a drawer needs hints that point at the anime, and someone at the stand wrote three for every anime the deck may
// show; an even pick from the whole catalog would show children's ONAs, two-minute commercials and worse on a stage
// screen. So the deck holds the anime with three hints that are safe to show, and the well-known and recent ones tend
// to come first.
// Use: const pool = buildDeckPool(catalog, hintList); let deck = createDeckState(pool); deck = advanceDeck(deck, pool);
// the card on screen is deck.order[deck.position], getCardNumber(deck, pool) of pool.length. The library lists the
// anime the deck may show (isDeckWorthy) and which of them it deals (isInDeck).

import type { AnimeCatalog, AnimeType, CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHintList } from '@/modules/pictionary/data/animeHints';
import { hasAllHints } from '@/modules/pictionary/lib/findAnimeHints';

// How much an anime's age counts in the order, newest first: an anime gets the weight of the first row its year
// reaches, and one without a year counts as the oldest. Popularity alone favours the classics, which had the most years
// to gather AniList users, while a convention crowd mostly knows what aired in the last ten years.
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

// A sequel less popular than the anime it continues stays out: "Attack on Titan Season 2" has the hints of the first
// season, so it would be the same drawing.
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

// Whether an anime is safe and fit for the deck: a series or a film with a cover that has aired, and not a sequel the
// first season already stands for. Ecchi stays out, because the deck shows on a stage screen.
export const isDeckWorthy = (anime: CatalogAnime, now: Date): boolean => {
	if (!DECK_TYPES.has(anime.type) || !anime.picture || anime.genres.includes('Ecchi')) {
		return false;
	}

	if (isOvershadowedSequel(anime)) {
		return false;
	}

	return hasAired(anime, now);
};

// Whether the deck deals an anime: safe and fit, and with all three hand-written hints, so every card swiped to has
// hints that point at it. An anime that gets its third hint in the library joins the deck.
export const isInDeck = (
	anime: CatalogAnime,
	hintList: AnimeHintList,
	animeById: Map<number, CatalogAnime>,
	now: Date,
): boolean => isDeckWorthy(anime, now) && hasAllHints(hintList, anime, animeById);

// The anime the deck deals. The search still finds the others.
export const buildDeckPool = (catalog: AnimeCatalog, hintList: AnimeHintList): CatalogAnime[] => {
	const now = new Date();
	const animeById = new Map(catalog.data.map((anime) => [anime.mal_id, anime]));

	return catalog.data.filter((anime) => isInDeck(anime, hintList, animeById, now));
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

// The place of the card on screen in its round through the pool, from 1, for "Kaart 3 van 412"; 0 for an empty pool.
// Every round the order is topped up with holds the whole pool once, so the place is the position within its round.
export const getCardNumber = (state: DeckState, pool: CatalogAnime[]): number => {
	if (pool.length === 0) {
		return 0;
	}

	return (state.position % pool.length) + 1;
};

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
