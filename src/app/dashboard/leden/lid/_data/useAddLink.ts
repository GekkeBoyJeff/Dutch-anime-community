// What: adds a link between two members (what kind, a note, and optionally a ticket) and loads everything in "Leden"
// again. A toast says whether it worked.
// Why: "Koppeling toevoegen" under "Koppelingen" of a dossier; its dialog only asks, the page adds. It is one row in
// the database that both members' dossiers show.
// Use: const addLink = useAddLink(); addLink.mutate(link, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { LinkKind } from '../../_parts/linkKinds';

import type { DossierMember, DossierTicket, LinkedMember } from './loadDossier';

// A link as the dialog sends it: from the member of the dossier to the other member.
export type NewLink = {
	member: DossierMember;
	other: LinkedMember;
	kind: LinkKind;
	note: string;
	// The ticket it is about. Defaults to none.
	ticket?: DossierTicket;
};

const addLink = async (link: NewLink): Promise<void> => {
	const { error } = await getSupabase().from('member_links').insert({
		member_id: link.member.id,
		other_member_id: link.other.id,
		kind: link.kind,
		note: link.note,
		ticket_id: link.ticket?.id ?? null,
	});

	if (error) {
		throw error;
	}
};

// A link stands at both members and in the log, so everything under 'members' loads again.
export const useAddLink = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: addLink,
		// The toast shows as soon as the link is added; the save stays pending until the dossier has loaded again.
		onSuccess: (_data, link) => {
			notify({ title: `De koppeling staat bij ${link.member.name} en bij ${link.other.name}.` });

			return queryClient.invalidateQueries({ queryKey: ['members'] });
		},
		onError: () => notify({
			title: 'De koppeling is niet toegevoegd. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
