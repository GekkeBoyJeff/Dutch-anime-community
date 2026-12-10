// The media library of "Inhoud": every photo, uploading, saving what is on one and removing it. "Inhoud › Media" shows
// the library and "Kies een foto" (MediaPicker) chooses from it, so it loads once for both. Everyone with access to
// "Inhoud" reads and changes it (RLS); the bucket is public, so the site shows a photo without signing in.

import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { eventChoicesQuery } from '@/data/events/eventChoices';
import { getSupabase } from '@/data/supabase';
import { uploadImage } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import { getImagePaths } from '@/lib/imageWidths.mjs';
import type { Tables } from '@/types/database.types';

// The public bucket that holds the photos of the media library.
const MEDIA_BUCKET = 'media';

// The photo types the media bucket takes.
export const MEDIA_FILE_TYPES = 'image/jpeg,image/png,image/webp,image/svg+xml';

// The biggest photo that may be uploaded: 10 MB, the limit of the bucket.
export const MAX_MEDIA_SIZE = 10 * 1024 * 1024;

// The address of a photo. A path that starts with "/" is a file of the site itself (public/media/), and a full address
// (http…) is passed on as it is; any other path is a file in the media bucket, which is public, so its address works
// without signing in.
export const getMediaUrl = (path: string): string => {
	if (path.startsWith('/') || path.startsWith('http')) {
		return path;
	}

	return getSupabase().storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
};

const loadMedia = async () => {
	const { data } = await getSupabase().from('media').select('*').order('created_at', { ascending: false }).throwOnError();

	return data;
};

// Every photo, newest first. An upload, a change or a removal loads it again everywhere.
export const mediaQuery = () => queryOptions({
	queryKey: ['content', 'media'],
	queryFn: loadMedia,
});

const loadMediaWithEvents = async (client: QueryClient) => {
	const [media, events] = await Promise.all([
		client.fetchQuery(mediaQuery()),
		client.fetchQuery(eventChoicesQuery()),
	]);

	return {
		media,
		// The name of every event, by its id, newest first.
		events: new Map(events.map((event) => [event.id, event.name])),
	};
};

// What "Inhoud › Media" shows: the library and the names of the events a photo can belong to, because the page shows a
// photo's event under it and lets you choose one. Both come from the lists Inhoud shares, so they load once. Its key
// sits inside the library's, so an upload, a change or a removal loads it again too.
export const mediaWithEventsQuery = () => queryOptions({
	queryKey: ['content', 'media', 'with-events'],
	queryFn: ({ client }) => loadMediaWithEvents(client),
});

// What an upload sends: the photos, and the event they belong to (such as the con of a thank-you post). Defaults to
// none.
type MediaUpload = {
	files: File[];
	eventId?: number;
};

// Stops at the first photo that fails; the photos before it are in the library.
const uploadMedia = async ({ files, eventId }: MediaUpload) => {
	const uploaded: Tables<'media'>[] = [];

	for (const file of files) {
		const path = await uploadImage(MEDIA_BUCKET, file);
		const { data } = await getSupabase()
			.from('media')
			.insert({
				path,
				file_name: file.name.slice(0, 200),
				event_id: eventId ?? null,
			})
			.select()
			.single()
			.throwOnError();

		uploaded.push(data);
	}

	return uploaded;
};

// Uploads photos one after the other, each in its widths, under the name it had on the uploader's computer, and returns
// the new rows. "Inhoud › Media" says it in a toast and "Kies een foto" in the dialog, so the toasts are at their calls.
// The library loads again after a failure too, because the photos before the one that failed are in.
export const useUploadMedia = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: uploadMedia,
		onSettled: () => queryClient.invalidateQueries({ queryKey: mediaQuery().queryKey }),
	});
};

// An empty text is stored as nothing, so the photo has no alt text instead of an empty one.
const saveMedia = async (media: Tables<'media'>): Promise<void> => {
	await getSupabase()
		.from('media')
		.update({
			alt: media.alt?.trim() || null,
			event_id: media.event_id,
		})
		.eq('id', media.id)
		.throwOnError();
};

// Saves what is on a photo and the event it belongs to: "Opslaan" in the drawer of a photo.
export const useSaveMedia = () => useSave({
	save: saveMedia,
	failure: 'Niet opgeslagen. Probeer het nog eens.',
	refresh: [mediaQuery().queryKey],
});

const removeMedia = async (media: Tables<'media'>): Promise<void> => {
	const supabase = getSupabase();

	await supabase.from('media').delete().eq('id', media.id).throwOnError();

	if (!media.path.startsWith('/')) {
		// Its error is not checked: the photo is out of the library, and a file left in the bucket is shown nowhere, so
		// saying the removal failed would be wrong.
		await supabase.storage.from(MEDIA_BUCKET).remove(getImagePaths(media.path));
	}
};

// Removes a photo: "Verwijderen" in the drawer of a photo. An uploaded photo's file goes with its widths; a photo of the
// site itself ("/media/…") is part of the build, so only its row goes.
export const useRemoveMedia = () => useSave({
	save: removeMedia,
	success: 'Verwijderd uit Media.',
	failure: 'Niet verwijderd. Probeer het nog eens.',
	refresh: [mediaQuery().queryKey],
});
