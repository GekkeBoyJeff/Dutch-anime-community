// The packing list of a con on "Meenemen": adding what to bring, removing it, and ticking it off. The staff of the con
// changes it, and everyone ticks only their own things: only who brings a thing knows it is packed (RLS).

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { conventionQuery } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

import { useSave } from '../../_data/useSave';

// The thing to add: on which con's list, what it is, and who on the staff brings it.
type NewPackingItem = {
	eventId: number;
	name: string;
	staffId: number;
};

const addPackingItem = async ({ eventId, name, staffId }: NewPackingItem): Promise<void> => {
	await getSupabase().from('packing_list').insert({
		event_id: eventId,
		name,
		staff_id: staffId,
	}).throwOnError();
};

// Adds something to bring, with who brings it.
export const useAddPackingItem = () => useSave({
	save: addPackingItem,
	failure: 'Toevoegen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

const removePackingItem = async (itemId: number): Promise<void> => {
	await getSupabase().from('packing_list').delete().eq('id', itemId).throwOnError();
};

// Removes something from the list.
export const useRemovePackingItem = () => useSave({
	save: removePackingItem,
	failure: 'Weghalen lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// Which thing, and whether it is packed now.
type PackingTick = {
	itemId: number;
	isPacked: boolean;
};

const tickPackingItem = async ({ itemId, isPacked }: PackingTick): Promise<void> => {
	await getSupabase().from('packing_list').update({ is_packed: isPacked }).eq('id', itemId).throwOnError();
};

// Ticks a thing as packed, or unticks it. It saves by itself, without "Opslaan", so the tick moves at once and goes back
// with a toast when saving fails.
export const useTickPackingItem = (eventId: number, ownMemberId: number) => {
	const queryClient = useQueryClient();
	const { queryKey } = conventionQuery(eventId, ownMemberId);
	// The ticks on this con's list share this key, so the hook can tell whether another one is still on its way.
	const mutationKey = [...queryKey, 'tick'];

	// Puts one tick in the loaded con, over the ones there now, so two things ticked quickly do not undo each other.
	const showTick = (itemId: number, isPacked: boolean) => queryClient.setQueryData(queryKey, (convention) => convention && {
		...convention,
		packing: convention.packing.map((item) => (item.id === itemId
			? {
				...item,
				is_packed: isPacked,
			}
			: item)),
	});

	return useMutation({
		mutationKey,
		mutationFn: tickPackingItem,
		// A load still on its way is stopped first, so it cannot put the old tick back.
		onMutate: async ({ itemId, isPacked }) => {
			await queryClient.cancelQueries({ queryKey });
			showTick(itemId, isPacked);
		},
		onError: (_error, { itemId, isPacked }) => {
			showTick(itemId, !isPacked);
			notify({
				title: 'Afvinken lukte niet. Probeer het opnieuw.',
				type: 'error',
			});
		},
		// The con loads again once the last of several quick ticks is saved, so one answer cannot undo another. Everything
		// about the event loads again with it: the event's page counts what is packed too.
		onSettled: async () => {
			if (queryClient.isMutating({ mutationKey }) === 1) {
				await queryClient.invalidateQueries({ queryKey: ['events', eventId] });
			}
		},
	});
};
