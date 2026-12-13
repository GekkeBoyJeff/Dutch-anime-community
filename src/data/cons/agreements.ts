// What was agreed with a con, under "Wat er is afgesproken" on its tab "Contacten": writing down a new line. The lines
// load with the convention (conventions.ts), newest first. Only Cons reads them, and only with edit access writes one
// (RLS); a line is written once and never changed or removed, so together they are the history of what was agreed.
// Whoever writes it down is noted by the column's default.

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';

// A line to write down, and the convention it was agreed with.
type NewConventionAgreement = {
	conventionId: number;
	text: string;
};

// "Opslaan" under "Wat er is afgesproken". No toast when it worked: the line appears at the top of the list.
export const useWriteConventionAgreement = () => useSave({
	save: ({ conventionId, text }: NewConventionAgreement) => getSupabase()
		.from('convention_agreements')
		.insert({
			convention_id: conventionId,
			text: text.trim(),
		})
		.throwOnError(),
	failure: 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['cons']],
});
