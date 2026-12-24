// The links between two members ("Ruzie", "Zelfde persoon" …): adding one and removing one; the links themselves load
// with the dossier, and the kinds with their words are in lib/members/linkKinds.ts. RLS gives them to everyone with
// access to "Leden"; adding (under your own name) and removing need edit access. A link is one row that both members'
// dossiers show, so every save loads both again.

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { DossierLink, DossierMember, LinkedMember } from '@/modules/members/data/dossier';
import type { LinkKind } from '@/modules/members/lib/linkKinds';

// A link as the dialog sends it: from the member of the dossier to the other member, with the link to the message in
// Discord it is about, or none.
export type NewLink = {
	member: DossierMember;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	messageUrl?: string;
};

// Adds a link: "Koppeling toevoegen" under "Koppelingen" of a dossier.
export const useAddLink = () => useSave({
	save: (link: NewLink) => getSupabase().from('member_links').insert({
		member_id: link.member.id,
		other_member_id: link.other.id,
		kind: link.kind,
		note: link.note,
		discord_message_url: link.messageUrl ?? null,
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
