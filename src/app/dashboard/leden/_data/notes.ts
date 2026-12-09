// The notes on a member's dossier, under "Notities": adding one and removing one; the notes themselves load with the
// dossier. RLS gives them to everyone with access to "Leden"; adding (always under your own name, which the database
// fills in) and removing need edit access. Every save lands in the log.

import { getSupabase } from '@/lib/supabase';

import { useSave } from '../../_data/useSave';

// A note as the tab sends it: about which member, and what it says.
type NewNote = {
	memberId: number;
	body: string;
};

// Adds a note: "Notitie toevoegen" under "Notities".
export const useAddNote = () => useSave({
	save: (note: NewNote) => getSupabase().from('member_notes').insert({
		member_id: note.memberId,
		body: note.body,
	}).throwOnError(),
	success: 'Notitie opgeslagen.',
	failure: 'De notitie is niet opgeslagen. Probeer het opnieuw.',
	refresh: [['members']],
});

// Removes a note through remove_member_note(), which decides whether it archives or deletes it: "Verwijderen" on a
// note. The tab only shows the matching buttons and words.
export const useRemoveNote = () => useSave({
	save: (noteId: number) => getSupabase().rpc('remove_member_note', { target_note: noteId }).throwOnError(),
	success: 'Notitie verwijderd.',
	failure: 'Verwijderen lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
