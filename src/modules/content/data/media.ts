// The media library of "Inhoud": every photo, uploading, saving what is on one and removing it. "Inhoud › Media" shows
// the library and "Kies een foto" (MediaPicker) chooses from it, so it loads once for both. Everyone with access to
// "Inhoud" reads and changes it (RLS); the bucket is public, so the site shows a photo without signing in. The database
// refuses to remove a photo a page or a post still shows, and media_uses() says where it is.

import type { PostgrestError } from '@supabase/supabase-js';
import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { removeImage, uploadImage } from '@/data/uploadImage';
import { useSave } from '@/data/useSave';
import { findModule } from '@/lib/dashboardModules';
import { buildPageEditorUrl, buildPostUrl, POSTS_URL, SITE_PAGES_URL } from '@/lib/urls/buildContentUrls';
import type { IconName } from '@/materials/basics/Icon/Icon';
import type { KeyedListItem } from '@/materials/components/ListItem/ListItem';
import { MEDIA_BUCKET } from '@/modules/content/data/mediaPhotos';
import { UNTITLED_POST } from '@/modules/content/data/posts';
import { eventChoicesQuery } from '@/modules/events/data/eventChoices';
import type { Tables } from '@/types/database.types';

// The photo types the media bucket takes.
export const MEDIA_FILE_TYPES = 'image/jpeg,image/png,image/webp,image/svg+xml';

// The biggest photo that may be uploaded: 10 MB, the limit of the bucket.
export const MAX_MEDIA_SIZE = 10 * 1024 * 1024;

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
		client.query(mediaQuery()),
		client.query(eventChoicesQuery()),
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

// Stops at the first photo that fails; the photos before it are in the library, and the files of the one that failed
// do not stay in the bucket.
const uploadMedia = async ({ files, eventId }: MediaUpload) => {
	const uploaded: Tables<'media'>[] = [];

	for (const file of files) {
		const path = await uploadImage(MEDIA_BUCKET, file);

		try {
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
		} catch (error) {
			// Without its row the photo is in no library, so nothing would ever show or remove it.
			await removeImage(MEDIA_BUCKET, path);
			throw error;
		}
	}

	return uploaded;
};

// Uploads photos one after the other, each in its widths, under the name it had on the uploader's computer, and returns
// the new rows. "Inhoud › Media" says it in a toast and "Kies een foto" in the dialog, so the toasts are at their calls.
// The library loads again after a failure too, because the photos before the one that failed are in.
export const useUploadMedia = () => useSave({
	save: uploadMedia,
	refresh: [mediaQuery().queryKey],
	refreshAfterFailure: true,
});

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

// The icon of a page in the menu of "Inhoud" ("Pagina’s", "Posts"), so a row of a page or a post shows the same one.
const getContentPageIcon = (url: string): IconName | undefined => findModule('content')?.pages.find((page) => page.url === url)?.icon;

// The pages and posts that show a photo, as rows of the dialog after "Verwijderen": the title, what it is with the icon
// of "Pagina’s" or "Posts" in the menu of "Inhoud", and the link to its editor.
const loadMediaUses = async (mediaId: number): Promise<KeyedListItem[]> => {
	const { data } = await getSupabase().rpc('media_uses', { target_media: mediaId }).throwOnError();

	return data.map((use): KeyedListItem => {
		if (use.kind === 'page') {
			return {
				key: `page-${use.id}`,
				title: use.title,
				sub: 'Pagina',
				mark: { icon: getContentPageIcon(SITE_PAGES_URL) ?? 'file' },
				url: buildPageEditorUrl(use.id),
			};
		}

		return {
			key: `post-${use.id}`,
			title: use.title || UNTITLED_POST,
			sub: 'Post',
			mark: { icon: getContentPageIcon(POSTS_URL) ?? 'file' },
			url: buildPostUrl(use.id),
		};
	});
};

// The code the database refuses with when a page or a post still shows the photo (refuse_removing_used_media): the
// code of a row that another row still points at.
const MEDIA_IN_USE = '23503';

// The row goes first and the files after it. While a page or a post shows the photo the database refuses the row, out
// loud, and the bucket its files, so a refused photo keeps both. A refusal returns the pages and posts that show the
// photo; when they were all taken out in the meantime it fails like any other error, and trying again works.
const removeMedia = async (media: Tables<'media'>): Promise<KeyedListItem[]> => {
	try {
		await getSupabase().from('media').delete().eq('id', media.id).throwOnError();
	} catch (error) {
		const isInUse = (error as Partial<PostgrestError>).code === MEDIA_IN_USE;
		const uses = isInUse ? await loadMediaUses(media.id) : [];

		if (uses.length > 0) {
			return uses;
		}

		throw error;
	}

	if (!media.path.startsWith('/')) {
		await removeImage(MEDIA_BUCKET, media.path);
	}

	return [];
};

// Removes a photo: "Verwijderen" in the drawer of a photo. An uploaded photo's file goes with its widths; a photo of the
// site itself ("/media/…") is part of the build, so only its row goes. A photo a page or a post still shows stays: the
// save then returns where it is (media_uses()), which the page lists in a dialog instead of a toast, and it returns
// none once the photo is removed.
export const useRemoveMedia = () => useSave({
	save: removeMedia,
	success: (_media, uses) => (uses.length === 0 ? 'Verwijderd uit Media.' : undefined),
	failure: 'Niet verwijderd. Probeer het nog eens.',
	refresh: [mediaQuery().queryKey],
});
