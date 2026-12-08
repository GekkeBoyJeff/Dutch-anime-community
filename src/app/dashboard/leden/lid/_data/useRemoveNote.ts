// What: removes a note through remove_member_note(), which decides whether it archives or deletes it, and loads
// everything in "Leden" again. A toast says whether it worked.
// Why: "Verwijderen" on a note under "Notities" of a dossier. The database decides what removing does; the tab only
// shows the matching buttons and words.
// Use: const removeNote = useRemoveNote(); removeNote.mutate(noteId);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const removeNote = async (noteId: number): Promise<void> => {
	const { error } = await getSupabase().rpc('remove_member_note', { target_note: noteId });

	if (error) {
		throw error;
	}
};

// Removing a note changes the dossier and the log, so everything under 'members' loads again.
export const useRemoveNote = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeNote,
		// The toast shows as soon as the note is removed; the dossier then loads again.
		onSuccess: () => {
			notify({ title: 'Notitie verwijderd.' });

			return queryClient.invalidateQueries({ queryKey: ['members'] });
		},
		onError: () => notify({
			title: 'Verwijderen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
