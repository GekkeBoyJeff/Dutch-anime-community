// What: finds an anime's hand-written hints in the hint list (its own, an alias's, or its first season's), whether it
// has all three, the label that says how far they are, and the list with one anime's hints saved.
// Why: a sequel or a film shares the hints of the series it belongs to, and the deck, the round and the library must
// find them the same way. A round needs all three hints, so the deck, the search and the library count them by one
// rule.
// Use: const hints = findAnimeHints(hintList, anime, animeById);
// const isComplete = hasAllHints(hintList, anime, animeById); canDrawAnime(hints.length)
// after a save: const next = addSavedHints(hintList, malId, hints);

import type { TagProps } from '@/materials/basics/Tag/Tag';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint, AnimeHintList } from '@/modules/pictionary/data/animeHints';
import { MAX_HINTS } from '@/modules/pictionary/lib/hintShape';

// How far back a sequel's line of prequels is followed to find its entry; a long franchise has fewer entries than this.
const MAX_PREQUEL_STEPS = 12;

// The list with the hints of one anime saved.
export const addSavedHints = (hintList: AnimeHintList, malId: number, hints: AnimeHint[]): AnimeHintList => ({
	...hintList,
	hints: {
		...hintList.hints,
		[String(malId)]: hints,
	},
});

// The hand-written hints of an anime: its own, the ones of the entry it is an alias of, or the first ones along its
// line of prequels, so a sequel gets the hints of its first season; null when it has none.
export const findAnimeHints = (
	hintList: AnimeHintList,
	anime: CatalogAnime,
	animeById: Map<number, CatalogAnime>,
): AnimeHint[] | null => {
	let current: CatalogAnime | undefined = anime;

	for (let step = 0; current && step < MAX_PREQUEL_STEPS; step += 1) {
		const ownHints = hintList.hints[String(current.mal_id)];
		const aliasId = hintList.aliases[String(current.mal_id)];
		const aliasHints = aliasId === undefined ? undefined : hintList.hints[String(aliasId)];
		const hints = ownHints ?? aliasHints;

		if (hints) {
			return hints;
		}

		current = current.prequel ? animeById.get(current.prequel.mal_id) : undefined;
	}

	return null;
};

// Whether an anime with this many hand-written hints can be drawn: a round needs all three. The search's posters, its
// line about the library, Enter in the search and the deck all go by it.
export const canDrawAnime = (hintCount: number): boolean => hintCount >= MAX_HINTS;

// Whether an anime has all three hand-written hints (its own, the ones it is an alias of, or its first season's): the
// deck deals only such anime.
export const hasAllHints = (
	hintList: AnimeHintList,
	anime: CatalogAnime,
	animeById: Map<number, CatalogAnime>,
): boolean => canDrawAnime(findAnimeHints(hintList, anime, animeById)?.length ?? 0);

// The label that says how far the hints of an anime are: "✓ 3 hints" in green once it can be drawn, otherwise how
// many there are, in grey. What a search found shows it on the cover, and the library beside the title of a row.
export const getHintTag = (hintCount: number): TagProps => {
	if (canDrawAnime(hintCount)) {
		return {
			value: `${MAX_HINTS} hints`,
			tone: 'good',
			icon: 'check',
		};
	}

	return {
		value: hintCount === 0 ? 'Nog geen hints' : `${hintCount} van ${MAX_HINTS} hints`,
		tone: 'expired',
	};
};
