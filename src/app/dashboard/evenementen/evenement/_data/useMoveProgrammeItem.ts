// What: moves a part of an event's programme one place up or down by swapping its time with its neighbour's, so the
// times stay in order; then loads the events again. A toast says when it failed.
// Why: "Eerder" and "Later" in the ⋯ menu of a part on an event's "Programma". The two parts are saved one after the
// other, so after a failure of the second the event loads again too: the first has moved.
// Use: const moveItem = useMoveProgrammeItem(); moveItem.mutate({ item, other });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Database } from '@/types/database.types';

type ProgrammeItem = Database['public']['Tables']['programme_items']['Row'];

// The part that moves, and the neighbour it swaps places with.
type ProgrammeMove = {
	item: ProgrammeItem;
	other: ProgrammeItem;
};

const moveProgrammeItem = async ({ item, other }: ProgrammeMove): Promise<void> => {
	const first = await getSupabase().from('programme_items').update({ starts_at: other.starts_at }).eq('id', item.id);

	if (first.error) {
		throw first.error;
	}

	const second = await getSupabase().from('programme_items').update({ starts_at: item.starts_at }).eq('id', other.id);

	if (second.error) {
		throw second.error;
	}
};

export const useMoveProgrammeItem = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: moveProgrammeItem,
		onError: () => notify({
			title: 'Dat lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
		onSettled: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
	});
};
