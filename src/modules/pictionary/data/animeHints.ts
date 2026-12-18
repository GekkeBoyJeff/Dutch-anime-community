// Anime Pictionary's hand-written hints, from the table pictionary_anime: loading them, keeping the last list that
// loaded on the device, and saving one anime's hints from the library. The people at the stand add and change hints
// themselves (the "Bibliotheek"), so the hints live in the database instead of a file; the database refuses a save from
// anyone without edit access to "Apps", and a hint that does not keep the rules of hintShape.ts. A failing wifi at a
// convention must not take them away, so the game falls back to the copy on the device; the service worker cannot keep
// it, because it sends every Supabase request to the network on purpose, so no member data ends up in a cache.

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { loadInPages } from '@/data/loadInPages';
import { getSupabase } from '@/data/supabase';
import { notify } from '@/lib/notify';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import { addSavedHints } from '@/modules/pictionary/lib/findAnimeHints';
import { isHintKind } from '@/modules/pictionary/lib/hintShape';
import { getDisplayTitle } from '@/modules/pictionary/lib/readAnimeCatalog';

const STORAGE_KEY = 'dac-pictionary:hints';

// What sort of thing a hint is: a character, an object, a place, a moment, a creature, or a technique or power. Each
// shows with its word and icon from HINT_KINDS (hintShape.ts).
export type HintKind = 'character' | 'object' | 'place' | 'moment' | 'creature' | 'power';

// One hint, as the column pictionary_anime.hints holds it: what sort of thing it is, and what to draw, in Dutch.
export type AnimeHint = {
	kind: HintKind;
	// "Anya met haar pinda’s".
	text: string;
};

export type AnimeHintList = {
	// Per MAL id its one to three hints.
	hints: Record<string, AnimeHint[]>;
	// Per MAL id of a sequel or film, the MAL id whose hints it shares.
	aliases: Record<string, number>;
};

// The copy on the device, or null without one. A copy kept before the hints were text holds hints without a kind, and
// is not used: the next load replaces it.
const readCopy = (): AnimeHintList | null => {
	try {
		const text = localStorage.getItem(STORAGE_KEY);
		const copy = text ? JSON.parse(text) as AnimeHintList : null;
		const copiedHints = copy ? Object.values(copy.hints).flat() : [];

		return copiedHints.every((hint) => isHintKind(hint.kind)) ? copy : null;
	} catch {
		return null;
	}
};

// Stores the list as the copy on the device: after every load, and after a save in the library.
const keepHintListOnDevice = (hintList: AnimeHintList): void => {
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(hintList));
	} catch {
		// A private window can refuse storage; the game then needs the network again on the next visit.
	}
};

// The hints from the database, or when loading fails the copy of the last visit; without either it fails.
const loadAnimeHints = async (): Promise<AnimeHintList> => {
	try {
		// Ordered by MAL id, so a page never skips or repeats a row.
		const rows = await loadInPages((from, to) => getSupabase()
			.from('pictionary_anime')
			.select('mal_id, hints_from, hints')
			.order('mal_id')
			.range(from, to));
		const hintList: AnimeHintList = {
			hints: {},
			aliases: {},
		};

		for (const row of rows) {
			const key = String(row.mal_id);

			if (row.hints) {
				// The database's check holds every row to this shape (hintShape.ts).
				hintList.hints[key] = row.hints as AnimeHint[];
			}

			if (row.hints_from !== null) {
				hintList.aliases[key] = row.hints_from;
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

// The hints of every anime, which the stack, a round and the library read: from the database, or when that fails the
// copy on the device of the last visit; without either it fails.
export const animeHintsQuery = () => queryOptions({
	queryKey: ['pictionary', 'hints'],
	queryFn: loadAnimeHints,
	// Loaded once per opening of the game or the library and never by itself after that, so the stack does not change
	// under the player; a save in the library puts its hints in the cache itself (useSaveAnimeHints).
	staleTime: 'static',
	// Forgotten when the game or the library closes, so the next opening loads what other devices saved meanwhile.
	gcTime: 0,
	// Also tried without a network, so the copy on the device answers.
	networkMode: 'offlineFirst',
});

// What a save in the library holds: the anime, and its one to three hints.
type AnimeHintsSave = {
	anime: CatalogAnime;
	hints: AnimeHint[];
};

// Saves one anime's hints from the library ("Opslaan" on the page of its hints), with a toast when it fails. The list
// with these hints goes into the cache and on the device, so the game and the stack use them at once without loading
// every hint again.
export const useSaveAnimeHints = () => {
	const queryClient = useQueryClient();
	const { queryKey } = animeHintsQuery();

	return useMutation({
		// Also tried without a network, so a save on a failing wifi says so at once with its toast instead of waiting.
		networkMode: 'offlineFirst',
		mutationFn: async ({ anime, hints }: AnimeHintsSave) => {
			await getSupabase().from('pictionary_anime').upsert({
				mal_id: anime.mal_id,
				hints,
			}).throwOnError();
		},
		onSuccess: (_, { anime, hints }) => {
			const hintList = queryClient.setQueryData(queryKey, (loaded) => loaded && addSavedHints(loaded, anime.mal_id, hints));

			if (hintList) {
				keepHintListOnDevice(hintList);
			}

			notify({ title: `De hints van ${getDisplayTitle(anime)} zijn opgeslagen.` });
		},
		onError: () => notify({
			type: 'error',
			title: 'De hints zijn niet opgeslagen. Controleer de wifi en probeer het opnieuw.',
		}),
	});
};
