// What: the stack of Anime Pictionary: which anime it may show (the deck's pool, through the kind, season and genre
// filters), the cards on top in their random order, and stepping forward and back through it.
// Why: the stack keeps its order and place through every round, so the player comes back to the same anime on top; it
// is shuffled once per opening of the game, as soon as the anime and their hints are there, and again only when the
// filters change.
// Use: const stack = useAnimeStack(loaded, animeById); // loaded: the catalog and hints, undefined while they load
// <AnimeChooser items={stack.items} canGoBack={stack.canGoBack} filters={stack.filters} pool={stack.pool}
// onFiltersChange={stack.changeFilters} onNext={stack.next} onPrevious={stack.previous} … />

import { useMemo, useState } from 'react';

import type { AnimeCatalogAndHints, CatalogAnime } from '@/data/pictionary/animeCatalog';
import { advanceDeck, buildDeckPool, createDeckState, getStackIds, rewindDeck } from '@/lib/pictionary/animeDeck';
import type { DeckState } from '@/lib/pictionary/animeDeck';
import { DEFAULT_ANIME_FILTERS, matchesAnimeFilters } from '@/lib/pictionary/animeFilters';
import type { AnimeFilters } from '@/lib/pictionary/animeFilters';

// The anime the stack shows with these filters.
const getFilteredPool = (pool: CatalogAnime[], filters: AnimeFilters): CatalogAnime[] => pool.filter((anime) => matchesAnimeFilters(anime, filters));

export const useAnimeStack = (loaded: AnimeCatalogAndHints | undefined, animeById: Map<number, CatalogAnime>) => {
	const [filters, setFilters] = useState(DEFAULT_ANIME_FILTERS);
	const [deck, setDeck] = useState<DeckState | null>(null);
	// The stack follows the hints: an anime that gets a hint with a picture in the library joins it the next time the
	// stack fills up.
	const pool = useMemo(() => (loaded ? buildDeckPool(loaded.catalog, loaded.hintList) : []), [loaded]);
	const filteredPool = useMemo(() => getFilteredPool(pool, filters), [pool, filters]);

	// The first stack is shuffled in the render that first has the anime and their hints. React allows setting state
	// while rendering when it is behind a condition: it renders again at once, before anything shows.
	if (!deck && loaded) {
		setDeck(createDeckState(filteredPool));
	}

	const stackIds = deck ? getStackIds(deck) : [];

	const changeFilters = (nextFilters: AnimeFilters) => {
		setFilters(nextFilters);
		setDeck(createDeckState(getFilteredPool(pool, nextFilters)));
	};

	return {
		filters,
		pool,
		// The anime on top of the stack, then the ones behind it.
		items: stackIds.flatMap((malId) => animeById.get(malId) ?? []),
		canGoBack: Boolean(deck && deck.position > 0),
		changeFilters,
		next: () => setDeck((current) => current && advanceDeck(current, filteredPool)),
		previous: () => setDeck((current) => current && rewindDeck(current)),
	};
};
