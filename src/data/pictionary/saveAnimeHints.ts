// What: saves the hints of one anime from the library: uploads the pictures picked on this device, made small first,
// then writes the anime's row in pictionary_anime, and removes the uploaded pictures no hint shows any more.
// Why: the library uploads a picture only when someone presses "Opslaan", so a picture that is never saved is never
// uploaded. The upload and the save each fail with their own message, so they are two calls. A picture this save
// uploaded goes again when the row is not written, and one the anime showed before goes once it no longer does; the
// database refuses to remove a picture any hint still shows.
// Use: const savedEntries = await uploadPickedPictures(entries, pickedPictures);
// await saveAnimeHints(malId, savedEntries, wikiHost, previousEntries); // each throws when it fails

import type { AnimeHintEntry } from '@/data/pictionary/animeHints';
import { getSupabase } from '@/data/supabase';
import { removeImage, uploadImage } from '@/data/uploadImage';

// The public bucket the library's own pictures go into.
const PICTURE_BUCKET = 'pictionary-pictures';

// The longest side of a picture uploaded for a hint: about as sharp as the pictures from the wiki, and small to load.
const PICTURE_LONGEST_SIDE = 800;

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

// The hints with every picked picture uploaded, by the preview address a hint holds until then.
export const uploadPickedPictures = (entries: AnimeHintEntry[], pickedPictures: Map<string, File>): Promise<AnimeHintEntry[]> => {
	return Promise.all(entries.map((entry) => storePickedPicture(entry, pickedPictures)));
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
export const saveAnimeHints = async (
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
