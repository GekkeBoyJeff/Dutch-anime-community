// What: adds a thing to a con's packing list, with who brings it, and loads the events again. A toast says when it did
// not work.
// Why: "Iets toevoegen" on "Meenemen", for the event team; the database refuses it to anyone else.
// Use: const addItem = useAddPackingItem(); addItem.mutate({ eventId, name, staffId }, { onSuccess: () => … });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// The thing to add: on which con's list, what it is, and who on the staff brings it.
type NewPackingItem = {
	eventId: number;
	name: string;
	staffId: number;
};

const addPackingItem = async ({ eventId, name, staffId }: NewPackingItem): Promise<void> => {
	const { error } = await getSupabase().from('packing_list').insert({
		event_id: eventId,
		name,
		staff_id: staffId,
	});

	if (error) {
		throw error;
	}
};

export const useAddPackingItem = () => {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: addPackingItem,
		// The save stays pending until the list has loaded again, with the new thing on it.
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ['events'] }),
		onError: () => notify({
			title: 'Toevoegen lukte niet. Probeer het opnieuw.',
			type: 'error',
		}),
	});
};
