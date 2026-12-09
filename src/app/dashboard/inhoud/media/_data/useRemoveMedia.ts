// What: removes a photo from the media library: its row and, for an uploaded photo, its file with its widths; then
// loads the library again. A toast says whether it worked.
// Why: "Verwijderen" in the drawer of a photo on "Inhoud › Media". A photo of the site itself ("/media/…") is part of
// the build, so only its row goes.
// Use: const removeMedia = useRemoveMedia(); removeMedia.mutate(media, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getImagePaths } from '@/lib/imageWidths.mjs';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { MEDIA_BUCKET, mediaQuery } from '../../_data/loadMedia';
import type { MediaRow } from '../../_data/loadMedia';

const removeMedia = async (media: MediaRow): Promise<void> => {
	const supabase = getSupabase();
	const { error } = await supabase.from('media').delete().eq('id', media.id);

	if (error) {
		throw error;
	}

	if (!media.path.startsWith('/')) {
		// Its error is not checked: the photo is out of the library, and a file left in the bucket is shown nowhere, so
		// saying the removal failed would be wrong.
		await supabase.storage.from(MEDIA_BUCKET).remove(getImagePaths(media.path));
	}
};

export const useRemoveMedia = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeMedia,
		// The toast shows as soon as the photo is gone; the removal stays pending until the library has loaded again.
		onSuccess: () => {
			notify({ title: 'Verwijderd uit Media.' });

			return queryClient.invalidateQueries({ queryKey: mediaQuery().queryKey });
		},
		onError: () => notify({
			title: 'Niet verwijderd. Probeer het nog eens.',
			type: 'error',
		}),
	});
};
