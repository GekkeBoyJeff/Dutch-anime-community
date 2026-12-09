// What: takes a thing off a con's packing list, and loads the events again. A toast says when it did not work.
// Why: the bin beside a thing on "Meenemen", for the event team; the database refuses it to anyone else.
// Use: const removeItem = useRemovePackingItem(); removeItem.mutate(itemId);

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

const removePackingItem = async (itemId: number): Promise<void> => {
	const { error } = await getSupabase().from('packing_list').delete().eq('id', itemId);

	if (error) {
		throw error;
	}
};

export const useRemovePackingItem = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: removePackingItem,
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
		onError: () => notify({
			title: 'Weghalen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
