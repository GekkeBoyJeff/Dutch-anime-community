// What: finds an anime's hand-picked hints and wiki in the hint list (its own, an alias's, or its first season's),
// whether it has a hint with something to draw from, and the list with one anime's hints saved.
// Why: a sequel or a film shares the hints of the series it belongs to, and the deck, the round and the library must
// find them the same way.
// Use: const entries = findAnimeHints(hintList, anime, animeById);
// const wiki = findAnimeWiki(hintList, anime, animeById);
// const hasPicture = hasHintPicture(hintList, anime, animeById);
// after a save: const next = addSavedHints(hintList, malId, entries, wiki); keepHintListOnDevice(next);

import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import type { AnimeHintEntry, AnimeHintList } from '@/data/pictionary/animeHints';

// How far back a sequel's line of prequels is followed to find its entry; a long franchise has fewer entries than this.
const MAX_PREQUEL_STEPS = 12;

// The list with the hints of one anime saved: its hints, and its wiki or none.
export const addSavedHints = (hintList: AnimeHintList, malId: number, entries: AnimeHintEntry[], wikiHost: string | null): AnimeHintList => {
	const key = String(malId);
	const wikis = { ...hintList.wikis };

	if (wikiHost) {
		wikis[key] = wikiHost;
	} else {
		delete wikis[key];
	}

	return {
		...hintList,
		hints: {
			...hintList.hints,
			[key]: entries,
		},
		wikis,
	};
};

// The entry of an anime in one of the hint list's lists (its hints or its wiki): its own, the one of the entry it is an
// alias of, or the first one along its line of prequels. A sequel gets the hints of its first season.
const findAnimeEntry = <T>(
	entries: Record<string, T>,
	aliases: Record<string, number>,
	anime: CatalogAnime,
	animeById: Map<number, CatalogAnime>,
): T | null => {
	let current: CatalogAnime | undefined = anime;

	for (let step = 0; current && step < MAX_PREQUEL_STEPS; step += 1) {
		const ownEntry = entries[String(current.mal_id)];
		const aliasId = aliases[String(current.mal_id)];
		const aliasEntry = aliasId === undefined ? undefined : entries[String(aliasId)];
		const entry = ownEntry ?? aliasEntry;

		if (entry) {
			return entry;
		}

		current = current.prequel ? animeById.get(current.prequel.mal_id) : undefined;
	}

	return null;
};

// The hand-picked hints of an anime (its own, an alias's, or its first season's), or null when it has none.
export const findAnimeHints = (
	hintList: AnimeHintList,
	anime: CatalogAnime,
	animeById: Map<number, CatalogAnime>,
): AnimeHintEntry[] | null => findAnimeEntry(hintList.hints, hintList.aliases, anime, animeById);

// The host of an anime's Fandom wiki (its own, an alias's, or its first season's), or null when it has none.
export const findAnimeWiki = (
	hintList: AnimeHintList,
	anime: CatalogAnime,
	animeById: Map<number, CatalogAnime>,
): string | null => findAnimeEntry(hintList.wikis, hintList.aliases, anime, animeById);

// Whether an anime has a hand-picked hint with something to draw from (its own, the one it is an alias of, or its first
// season's): a picture from Danbooru, from the wiki or uploaded in the library, or a character's portrait. The deck
// only deals such anime, and the library lists the others to give them one.
export const hasHintPicture = (
	hintList: AnimeHintList,
	anime: CatalogAnime,
	animeById: Map<number, CatalogAnime>,
): boolean => {
	const entries = findAnimeHints(hintList, anime, animeById);

	return entries !== null && entries.some((entry) => Boolean(entry.picture || entry.portrait));
};
