// What: loads Anime Pictionary's hand-picked hints from the database, keeps the last list that loaded on the device, and
// stores that copy again after a save in the game.
// Why: the people at the stand add and change hints themselves (the "Bibliotheek"), so the hints live in the table
// pictionary_anime instead of a file. A failing wifi at a convention must not take them away, so the game falls back to
// the copy on the device. The service worker cannot keep it: it sends every Supabase request to the network on purpose,
// so no member data ends up in a cache.
// Use: const hintList = await loadAnimeHints(); after a save: const next = addSavedHints(hintList, malId, entries, wiki);
// keepHintListOnDevice(next);
// const entries = findAnimeEntry(hintList.hints, hintList.aliases, anime, animeById);

import { loadInPages } from '@/lib/loadInPages';
import { getSupabase } from '@/lib/supabase';

const STORAGE_KEY = 'dac-pictionary:hints';

// The portrait of the character a hint is about: their name, and the file in the characters file's image folder.
export type AnimeHintPortrait = {
	name: string;
	file: string;
};

// One hand-picked hint, as a row stores it, with a picture (from the anime's wiki or uploaded in the library) or the
// portrait of the character it is about; with neither, the hint screen shows its words as extra information instead.
export type AnimeHintEntry = {
	// What to draw, in Dutch: "Een duivelsvrucht".
	text: string;
	// The same in English, for the wiki's search: "A devil fruit".
	search: string;
	// The address of its picture, on the wiki ("https://static.wikia.nocookie.net/…") or uploaded in the library (the
	// bucket pictionary-pictures).
	picture?: string;
	portrait?: AnimeHintPortrait;
};

export type AnimeHintList = {
	// Per MAL id its three hints.
	hints: Record<string, AnimeHintEntry[]>;
	// Per MAL id of a sequel or film, the MAL id whose hints it shares.
	aliases: Record<string, number>;
	// Per MAL id, the host of its Fandom wiki: "onepiece.fandom.com".
	wikis: Record<string, string>;
};

const readCopy = (): AnimeHintList | null => {
	try {
		const text = localStorage.getItem(STORAGE_KEY);

		return text ? JSON.parse(text) as AnimeHintList : null;
	} catch {
		return null;
	}
};

export const keepHintListOnDevice = (hintList: AnimeHintList): void => {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(hintList));
	} catch {
		// A private window can refuse storage; the game then needs the network again on the next visit.
	}
};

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

// The hints from the database, or when loading fails the copy of the last visit; without either it fails.
export const loadAnimeHints = async (): Promise<AnimeHintList> => {
	try {
		// Ordered by MAL id, so a page never skips or repeats a row.
		const rows = await loadInPages((from, to) => getSupabase()
			.from('pictionary_anime')
			.select('mal_id, wiki, hints_from, hints')
			.order('mal_id')
			.range(from, to));
		const hintList: AnimeHintList = {
			hints: {},
			aliases: {},
			wikis: {},
		};

		for (const row of rows) {
			const key = String(row.mal_id);

			if (row.hints) {
				hintList.hints[key] = row.hints as AnimeHintEntry[];
			}

			if (row.hints_from !== null) {
				hintList.aliases[key] = row.hints_from;
			}

			if (row.wiki) {
				hintList.wikis[key] = row.wiki;
			}
		}

		keepHintListOnDevice(hintList);

		return hintList;
	} catch (error) {
		const copy = readCopy();

		if (copy) {
			return copy;
		}

		throw error;
	}
};
