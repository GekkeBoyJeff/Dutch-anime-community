// What: removes a link between two members and loads everything in "Leden" again. A toast says whether it worked.
// Why: "Weghalen" in the ⋯ menu of a link under "Koppelingen" of a dossier.
// Use: const removeLink = useRemoveLink(); removeLink.mutate(link);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import type { DossierLink } from './loadDossier';

const removeLink = async (link: DossierLink): Promise<void> => {
	const { error } = await getSupabase().from('member_links').delete().eq('id', link.id);

	if (error) {
		throw error;
	}
};

// A link stands at both members and in the log, so everything under 'members' loads again.
export const useRemoveLink = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeLink,
		// The toast shows as soon as the link is gone; the dossier then loads again.
		onSuccess: (_data, link) => {
			notify({ title: `De koppeling met ${link.other.name} is weggehaald.` });

			return queryClient.invalidateQueries({ queryKey: ['members'] });
		},
		onError: () => notify({
			title: 'Weghalen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
