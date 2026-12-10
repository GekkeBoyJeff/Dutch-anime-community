// What: saves the hints of one anime from the library: uploads the pictures picked on this device, made small first,
// then writes the anime's row in pictionary_anime.
// Why: the library uploads a picture only when someone presses "Opslaan", so a picture that is never saved is never
// uploaded. The upload and the save each fail with their own message, so they are two calls.
// Use: const savedEntries = await uploadPickedPictures(entries, pickedPictures);
// await saveAnimeHints(malId, savedEntries, wikiHost); // each throws when it fails

import type { AnimeHintEntry } from '@/data/pictionary/animeHints';
import { getSupabase } from '@/data/supabase';
import { uploadImage } from '@/data/uploadImage';

// The longest side of a picture uploaded for a hint: about as sharp as the pictures from the wiki, and small to load.
const PICTURE_LONGEST_SIDE = 800;

// Uploads the picture someone picked for a hint, made small first, in place of its preview, and gives back the hint
// with the picture's public address. A hint without a picked picture stays as it is.
const storePickedPicture = async (entry: AnimeHintEntry, pickedPictures: Map<string, File>): Promise<AnimeHintEntry> => {
	const file = entry.picture ? pickedPictures.get(entry.picture) : undefined;

	if (!file) {
		return entry;
	}

	const path = await uploadImage('pictionary-pictures', file, { longestSide: PICTURE_LONGEST_SIDE });

	return {
		...entry,
		picture: getSupabase().storage.from('pictionary-pictures').getPublicUrl(path).data.publicUrl,
	};
};

// The hints with every picked picture uploaded, by the preview address a hint holds until then.
export const uploadPickedPictures = (entries: AnimeHintEntry[], pickedPictures: Map<string, File>): Promise<AnimeHintEntry[]> => {
	return Promise.all(entries.map((entry) => storePickedPicture(entry, pickedPictures)));
};

// Writes the anime's row: its three hints and the host of its wiki, or null without one.
export const saveAnimeHints = async (malId: number, entries: AnimeHintEntry[], wikiHost: string | null): Promise<void> => {
	const { error } = await getSupabase().from('pictionary_anime').upsert({
		mal_id: malId,
		wiki: wikiHost,
		hints: entries,
	});

	if (error) {
		throw error;
	}
};
