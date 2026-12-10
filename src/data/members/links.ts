// The links between two members ("Ruzie", "Zelfde persoon" …): the kinds and their words, adding one and removing
// one; the links themselves load with the dossier. RLS gives them to everyone with access to "Leden"; adding (under
// your own name) and removing need edit access. A link is one row that both members' dossiers show, so every save
// loads both again.

import type { DossierLink, DossierMember, DossierTicket, LinkedMember } from '@/data/members/dossier';
import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Enums } from '@/types/database.types';


export type LinkKind = Enums<'link_kind'>;

// The word "Leden" shows for each kind: on a dossier's links and history, in the dialog that adds a link, and in the
// log.
export const LINK_KIND_LABELS: Record<LinkKind, string> = {
	fight: 'Ruzie',
	drove_away: 'Joeg iemand weg',
	same_person: 'Zelfde persoon',
	other: 'Anders',
};

// A link as the dialog sends it: from the member of the dossier to the other member.
export type NewLink = {
	member: DossierMember;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	// The ticket it is about, when there is one.
	ticket?: DossierTicket;
};

// Adds a link: "Koppeling toevoegen" under "Koppelingen" of a dossier.
export const useAddLink = () => useSave({
	save: (link: NewLink) => getSupabase().from('member_links').insert({
		member_id: link.member.id,
		other_member_id: link.other.id,
		kind: link.kind,
		note: link.note,
		ticket_id: link.ticket?.id ?? null,
	}).throwOnError(),
	success: (link) => `De koppeling staat bij ${link.member.name} en bij ${link.other.name}.`,
	failure: 'De koppeling is niet toegevoegd. Probeer het opnieuw.',
	refresh: [['members']],
});

// Removes a link: "Weghalen" in the ⋯ menu of a link under "Koppelingen".
export const useRemoveLink = () => useSave({
	save: (link: DossierLink) => getSupabase().from('member_links').delete().eq('id', link.id).throwOnError(),
	success: (link) => `De koppeling met ${link.other.name} is weggehaald.`,
	failure: 'Weghalen lukte niet. Probeer het opnieuw.',
	refresh: [['members']],
});
