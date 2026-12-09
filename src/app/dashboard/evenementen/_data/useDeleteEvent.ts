// What: deletes an event through delete_event(), which tells everyone on its list in the same step, then removes its
// photo, and loads the events and Geld again. A toast says whether it worked.
// Why: "Verwijderen" in an event's ⋯ menu on "Overzicht" and "Concepten", and at the bottom of its form; the dialog
// only asks, the page deletes. Geld shows the names of the events, so it loads again too.
// Use: const deleteEvent = useDeleteEvent(); deleteEvent.mutate({ loaded, message }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getImagePaths } from '@/lib/imageWidths.mjs';
import { countEventList } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The event to delete, and a word to everyone on its list.
type EventDeletion = {
	loaded: LoadedEvent;
	// What everyone on its list reads with the notification. Defaults to none.
	message?: string;
};

// The database tells the list and deletes the event in one step (delete_event), so nobody is told about an event that
// stays. The photo is removed from Storage after that.
const deleteEvent = async ({ loaded, message }: EventDeletion): Promise<void> => {
	const supabase = getSupabase();
	const { error } = await supabase.rpc('delete_event', {
		target_event: loaded.event.id,
		message,
	});

	if (error) {
		throw error;
	}

	if (loaded.event.photo_path) {
		// The photo goes with its widths. Its error is not checked: the event is gone, and a photo left in Storage is
		// shown nowhere, so saying the delete failed would be wrong.
		await supabase.storage.from('event-photos').remove(getImagePaths(loaded.event.photo_path));
	}
};

export const useDeleteEvent = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteEvent,
		// The toast shows as soon as the event is gone; the save stays pending until the events have loaded again.
		onSuccess: (_data, { loaded }) => {
			const listCount = countEventList(loaded);
			const told = listCount === 1 ? 'De aanmelding kreeg een melding.' : `De ${listCount} aanmeldingen kregen een melding.`;

			notify({ title: listCount > 0 ? `${loaded.event.name} is verwijderd. ${told}` : `${loaded.event.name} is verwijderd.` });

			return Promise.all([
				queryClient.invalidateQueries({ queryKey: ['events'] }),
				queryClient.invalidateQueries({ queryKey: ['money'] }),
			]);
		},
		onError: () => notify({
			title: 'Verwijderen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
