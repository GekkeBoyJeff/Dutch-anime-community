// What: ticks a thing on a con's packing list as packed, or unticks it. The tick moves at once; when saving fails it
// goes back and a toast says so.
// Why: on "Meenemen" everyone ticks only their own things, because only who brings a thing knows it is packed; the
// update policy on packing_list refuses a tick on someone else's. A tick saves by itself, without an "Opslaan", so it
// shows before the database has answered.
// Use: const tickItem = useTickPackingItem(eventId, own.id); tickItem.mutate({ itemId, isPacked: true });

'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { conventionQuery } from '@/lib/loadConvention';
import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';

// Which thing, and whether it is packed now.
type PackingTick = {
	itemId: number;
	isPacked: boolean;
};

const tickPackingItem = async ({ itemId, isPacked }: PackingTick): Promise<void> => {
	const { error } = await getSupabase().from('packing_list').update({ is_packed: isPacked }).eq('id', itemId);

	if (error) {
		throw error;
	}
};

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
