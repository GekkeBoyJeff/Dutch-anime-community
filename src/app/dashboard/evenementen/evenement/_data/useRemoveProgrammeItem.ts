// What: removes a part from an event's programme, and loads the events again. A toast says whether it worked.
// Why: "Verwijderen" in the ⋯ menu of a part on an event's "Programma".
// Use: const removeItem = useRemoveProgrammeItem(); removeItem.mutate(item);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

const removeProgrammeItem = async (item: ProgrammeItem): Promise<void> => {
	const { error } = await getSupabase().from('programme_items').delete().eq('id', item.id);

	if (error) {
		throw error;
	}
};

export const useRemoveProgrammeItem = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removeProgrammeItem,
		// The toast shows as soon as the part is gone; the removal stays pending until the event has loaded again.
		onSuccess: (_data, item) => {
			notify({ title: `${item.title} is uit het programma.` });

			return queryClient.invalidateQueries({ queryKey: ['events'] });
		},
		onError: () => notify({
			title: 'Dat lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
