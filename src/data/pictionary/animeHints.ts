// Anime Pictionary's hand-picked hints, from the table pictionary_anime: loading them, keeping the last list that
// loaded on the device, and saving one anime's hints from the library. The people at the stand add and change hints
// themselves (the "Bibliotheek"), so the hints live in the database instead of a file; the database refuses a save from
// anyone without edit access to "Apps". A failing wifi at a convention must not take them away, so the game falls back
// to the copy on the device; the service worker cannot keep it, because it sends every Supabase request to the network
// on purpose, so no member data ends up in a cache.

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';

import { loadInPages } from '@/data/loadInPages';
import type { CatalogAnime } from '@/data/pictionary/animeCatalog';
import { getSupabase } from '@/data/supabase';
import { removeImage, uploadImage } from '@/data/uploadImage';
import { notify } from '@/lib/notify';
import { addSavedHints } from '@/lib/pictionary/findAnimeHints';
import { getDisplayTitle } from '@/lib/pictionary/readAnimeCatalog';

const STORAGE_KEY = 'dac-pictionary:hints';

// The public bucket the library's own pictures go into.
const PICTURE_BUCKET = 'pictionary-pictures';

// The longest side of a picture uploaded for a hint: about as sharp as the pictures from the wiki, and small to load.
const PICTURE_LONGEST_SIDE = 800;

// The toast for each step of a save that can fail: uploading a picked picture, and writing the anime's row.
const UPLOAD_FAILED = 'Het plaatje is niet geüpload. Controleer de wifi en probeer het opnieuw.';
const SAVE_FAILED = 'De hints zijn niet opgeslagen. Controleer de wifi en probeer het opnieuw.';

// The portrait of the character a hint is about: their name, and the file in the characters file's image folder.
export type AnimeHintPortrait = {
	name: string;
	file: string;
};

// One hand-picked hint, as a row stores it, with a picture (from Danbooru, from the anime's wiki, or uploaded in the
// library) or the portrait of the character it is about; with neither, the hint screen shows its words as extra
// information instead.
export type AnimeHintEntry = {
	// What to draw, in Dutch: "Een duivelsvrucht".
	text: string;
	// The same in English, for the wiki's search: "A devil fruit".
	search: string;
	// The address of its picture, on Danbooru ("https://cdn.donmai.us/…"), on the wiki
	// ("https://static.wikia.nocookie.net/…") or uploaded in the library (the bucket pictionary-pictures).
	picture?: string;
	// The pictures of the same detail found on Danbooru, the best first; the library offers them first.
	pictures?: string[];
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

// The hints of every anime, which the stack, a round and the library read: from the database, or when that fails the
// copy on the device of the last visit; without either it fails.
export const animeHintsQuery = () => queryOptions({
	queryKey: ['pictionary', 'hints'],
	queryFn: loadAnimeHints,
	// Loaded once per opening of the game and never by itself after that, so the stack does not change under the
	// player; a save in the library puts its hints in the cache itself (useSaveAnimeHints).
	staleTime: 'static',
	// Forgotten when the game closes, so the next opening loads what other devices saved meanwhile.
	gcTime: 0,
	// Also tried without a network, so the copy on the device answers.
	networkMode: 'offlineFirst',
});

// Uploads the picture someone picked for a hint, made small first, in place of its preview, and gives back the hint
// with the picture's public address. A hint without a picked picture stays as it is.
const storePickedPicture = async (entry: AnimeHintEntry, pickedPictures: Map<string, File>): Promise<AnimeHintEntry> => {
	const file = entry.picture ? pickedPictures.get(entry.picture) : undefined;

	if (!file) {
		return entry;
	}

	const path = await uploadImage(PICTURE_BUCKET, file, { longestSide: PICTURE_LONGEST_SIDE });

	return {
		...entry,
		picture: getSupabase().storage.from(PICTURE_BUCKET).getPublicUrl(path).data.publicUrl,
	};
};

// The paths in the bucket of the pictures these hints show that were uploaded in the library; a picture from Danbooru or
// the wiki has none.
const getUploadedPicturePaths = (entries: AnimeHintEntry[]): string[] => {
	const paths: string[] = [];

	for (const entry of entries) {
		const path = entry.picture?.split(`/${PICTURE_BUCKET}/`)[1];

		if (path) {
			paths.push(path);
		}
	}

	return paths;
};

// Removes each picture with its widths; see removeImage for why its error is not checked.
const removePictures = async (paths: string[]) => {
	for (const path of paths) {
		await removeImage(PICTURE_BUCKET, path);
	}
};

// Writes the anime's row: its three hints and the host of its wiki, or null without one. Then the uploaded pictures the
// hints showed before (as the library opened them) and no longer show go; when the row is not written, the pictures this
// save added go. The database keeps any picture a hint still shows, also when the earlier hints were out of date.
const writeAnimeHints = async (
	malId: number,
	entries: AnimeHintEntry[],
	wikiHost: string | null,
	previousEntries: AnimeHintEntry[],
): Promise<void> => {
	const savedPaths = getUploadedPicturePaths(entries);
	const previousPaths = getUploadedPicturePaths(previousEntries);

	try {
		await getSupabase().from('pictionary_anime').upsert({
			mal_id: malId,
			wiki: wikiHost,
			hints: entries,
		}).throwOnError();
	} catch (error) {
		await removePictures(savedPaths.filter((path) => !previousPaths.includes(path)));
		throw error;
	}

	await removePictures(previousPaths.filter((path) => !savedPaths.includes(path)));
};

// Waits for one step of a save, and fails with that step's toast as its message.
const runSaveStep = async <T>(step: Promise<T>, failure: string): Promise<T> => {
	try {
		return await step;
	} catch (error) {
		throw new Error(failure, { cause: error });
	}
};

// What a save in the library holds: the anime, its three hints, the host of its wiki or null without one, and the
// pictures picked on this device by the preview address a hint holds until they are uploaded.
type AnimeHintsSave = {
	anime: CatalogAnime;
	entries: AnimeHintEntry[];
	wikiHost: string | null;
	pickedPictures: Map<string, File>;
};

// Saves one anime's hints from the library ("Opslaan" in the hint editor). A picture picked on this device is uploaded
// only now, made small first, so a picture that is never saved is never uploaded; then the row is written, each step
// with its own toast when it fails. The list with these hints goes into the cache and on the device, so the game and
// the stack use them at once without loading every hint again.
export const useSaveAnimeHints = () => {
	const queryClient = useQueryClient();
	const { queryKey } = animeHintsQuery();

	return useMutation({
		// Also tried without a network, so a save on a failing wifi says so at once with its toast instead of waiting.
		networkMode: 'offlineFirst',
		mutationFn: async ({ anime, entries, wikiHost, pickedPictures }: AnimeHintsSave) => {
			const previousEntries = queryClient.getQueryData(queryKey)?.hints[String(anime.mal_id)] ?? [];
			const savedEntries = await runSaveStep(Promise.all(entries.map((entry) => storePickedPicture(entry, pickedPictures))), UPLOAD_FAILED);

			await runSaveStep(writeAnimeHints(anime.mal_id, savedEntries, wikiHost, previousEntries), SAVE_FAILED);

			return savedEntries;
		},
		onSuccess: (savedEntries, { anime, wikiHost }) => {
			const hintList = queryClient.setQueryData(queryKey, (loaded) => loaded && addSavedHints(loaded, anime.mal_id, savedEntries, wikiHost));

			if (hintList) {
				keepHintListOnDevice(hintList);
			}

			notify({ title: `De hints van ${getDisplayTitle(anime)} zijn opgeslagen.` });
		},
		// The step that failed gave its own toast as the error's message (runSaveStep).
		onError: (error) => notify({
			type: 'error',
			title: error.message,
		}),
	});
};
