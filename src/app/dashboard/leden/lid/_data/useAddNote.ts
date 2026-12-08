// What: adds a note to a member's dossier and loads everything in "Leden" again. A toast says whether it worked.
// Why: "Notitie toevoegen" under "Notities" of a dossier. The note goes in under the name of whoever writes it (the
// database fills that in) and lands in the log.
// Use: const addNote = useAddNote(); addNote.mutate({ memberId, body }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// A note as the tab sends it: about which member, and what it says.
type NewNote = {
	memberId: number;
	body: string;
};

const addNote = async (note: NewNote): Promise<void> => {
	const { error } = await getSupabase().from('member_notes').insert({
		member_id: note.memberId,
		body: note.body,
	});

	if (error) {
		throw error;
	}
};

// A note changes the dossier and the log, so everything under 'members' loads again.
export const useAddNote = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: addNote,
		// The toast shows as soon as the note is saved; the save stays pending until the dossier has loaded again.
		onSuccess: () => {
			notify({ title: 'Notitie opgeslagen.' });

			return queryClient.invalidateQueries({ queryKey: ['members'] });
		},
		onError: () => notify({
			title: 'De notitie is niet opgeslagen. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
