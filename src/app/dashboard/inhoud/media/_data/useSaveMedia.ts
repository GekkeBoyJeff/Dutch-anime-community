// What: saves what is on a photo and the event it belongs to, and loads the media library again. A toast says when it
// failed.
// Why: "Opslaan" in the drawer of a photo on "Inhoud › Media"; the drawer only asks, the page saves.
// Use: const saveMedia = useSaveMedia(); saveMedia.mutate(media, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { mediaQuery } from '../../_data/loadMedia';
import type { MediaRow } from '../../_data/loadMedia';

// Saves the photo's text and event as the drawer holds them.
const saveMedia = async (media: MediaRow): Promise<void> => {
	// An empty text is stored as nothing, so the photo has no alt text instead of an empty one.
	const { error } = await getSupabase()
		.from('media')
		.update({
			alt: media.alt?.trim() || null,
			event_id: media.event_id,
		})
		.eq('id', media.id);

	if (error) {
		throw error;
	}
};

export const useSaveMedia = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveMedia,
		// The save stays pending until the library has loaded again.
		onSuccess: () => queryClient.invalidateQueries({ queryKey: mediaQuery().queryKey }),
		onError: () => notify({
			title: 'Niet opgeslagen. Probeer het nog eens.',
			type: 'error',
		}),
	});
};
