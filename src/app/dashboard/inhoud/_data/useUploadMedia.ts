// What: uploads photos to the media library, one after the other: each file in its widths (uploadImage) with its row,
// under the name it had on the uploader's computer and with the event it belongs to; then loads the library again.
// Its answer is the new rows.
// Why: "Inhoud › Media" uploads several photos at once and says so in a toast; "Kies een foto" (MediaPicker) uploads
// one, chooses it, and says a failure in the dialog itself. Each screen says it in its own way, so the toasts are at
// the Media page's call instead of here.
// Use: const upload = useUploadMedia(); upload.mutate({ files, eventId }, { onSuccess: (uploaded) => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { uploadImage } from '@/lib/uploadImage';

import { MEDIA_BUCKET, mediaQuery } from './loadMedia';
import type { MediaRow } from './loadMedia';

// What an upload sends: the photos, and the event they belong to (such as the con of a thank-you post). Defaults to
// none.
type MediaUpload = {
	files: File[];
	eventId?: number;
};

// Stops at the first photo that fails; the photos before it are in the library.
const uploadMedia = async ({ files, eventId }: MediaUpload): Promise<MediaRow[]> => {
	const uploaded: MediaRow[] = [];

	for (const file of files) {
		const path = await uploadImage(MEDIA_BUCKET, file);
		const { data, error } = await getSupabase()
			.from('media')
			.insert({
				path,
				file_name: file.name.slice(0, 200),
				event_id: eventId ?? null,
			})
			.select()
			.single();

		if (error) {
			throw error;
		}

		uploaded.push(data);
	}

	return uploaded;
};

export const useUploadMedia = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: uploadMedia,
		// Also after a failure, because the photos before the one that failed are in. The upload stays pending until the
		// library has loaded again, so a new photo is in the list once it is chosen.
		onSettled: () => queryClient.invalidateQueries({ queryKey: mediaQuery().queryKey }),
	});
};
