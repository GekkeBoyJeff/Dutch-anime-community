// The packing list of a con on "Meenemen": adding what to bring, removing it, and ticking it off, and on "Start" at the
// end of a con day ticking off what went home again. The staff of the con changes it, and everyone ticks only their own
// things: only who brings a thing knows it is packed (RLS).

import { useQueryClient } from '@tanstack/react-query';

import { conventionQuery } from '@/data/events/convention';
import { getSupabase } from '@/data/supabase';
import { useSave, useSaveSwitch } from '@/data/useSave';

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

	// Puts one tick in the loaded con.
	const showTick = (itemId: number, isPacked: boolean) => queryClient.setQueryData(queryKey, (convention) => convention && {
		...convention,
		packing: convention.packing.map((item) => (item.id === itemId
			? {
				...item,
				is_packed: isPacked,
			}
			: item)),
	});

	return useSaveSwitch({
		queryKey,
		mutationKey: [...queryKey, 'tick'],
		save: tickPackingItem,
		show: ({ itemId, isPacked }: PackingTick, isBack) => showTick(itemId, isBack ? !isPacked : isPacked),
		failure: 'Afvinken lukte niet. Probeer het opnieuw.',
		// Everything about the event loads again: the event's page counts what is packed too.
		refresh: ['events', eventId],
	});
};

// Which thing the member brought, and whether it is back in their bag.
type TakeHomeTick = {
	itemId: number;
	isTakenHome: boolean;
};

const tickTakeHomeItem = async ({ itemId, isTakenHome }: TakeHomeTick): Promise<void> => {
	await getSupabase().from('packing_list').update({ is_taken_home: isTakenHome }).eq('id', itemId).throwOnError();
};

// Ticks a thing off on "Mee naar huis" at the end of a con day, or unticks it. It saves by itself: the tick moves at
// once in the loaded con and goes back with a toast when saving fails.
export const useTickTakeHomeItem = (eventId: number, ownMemberId: number) => {
	const queryClient = useQueryClient();
	const { queryKey } = conventionQuery(eventId, ownMemberId);

	// Puts one tick in the loaded con.
	const showTick = (itemId: number, isTakenHome: boolean) => queryClient.setQueryData(queryKey, (convention) => convention && {
		...convention,
		packing: convention.packing.map((item) => (item.id === itemId
			? {
				...item,
				is_taken_home: isTakenHome,
			}
			: item)),
	});

	return useSaveSwitch({
		queryKey,
		mutationKey: [...queryKey, 'take-home'],
		save: tickTakeHomeItem,
		show: ({ itemId, isTakenHome }: TakeHomeTick, isBack) => showTick(itemId, isBack ? !isTakenHome : isTakenHome),
		failure: 'Afvinken lukte niet. Probeer het opnieuw.',
		refresh: queryKey,
	});
};
