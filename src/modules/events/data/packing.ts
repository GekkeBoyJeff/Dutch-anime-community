// The packing list of a con on "Meenemen": adding what to bring, removing it, and ticking it off, and on "Start" at the
// end of a con day ticking off what went home again, and on a con of more days who takes what home for the night. The
// staff of the con changes it, and everyone ticks only their own things: only who brings a thing knows it is packed
// (RLS). The event team arranges the nights (arrange_night).

import { useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave, useSaveSwitch } from '@/data/useSave';
import { formatList } from '@/lib/formatList';
import { conEditionQuery } from '@/modules/events/data/conEdition';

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
	const { queryKey } = conEditionQuery(eventId, ownMemberId);

	// Puts one tick in the loaded con.
	const showTick = (itemId: number, isPacked: boolean) => queryClient.setQueryData(queryKey, (edition) => edition && {
		...edition,
		packing: edition.packing.map((item) => (item.id === itemId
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
	const { queryKey } = conEditionQuery(eventId, ownMemberId);

	// Puts one tick in the loaded con.
	const showTick = (itemId: number, isTakenHome: boolean) => queryClient.setQueryData(queryKey, (edition) => edition && {
		...edition,
		packing: edition.packing.map((item) => (item.id === itemId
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

// What goes home with whom the night after a day of the con.
type NightChoice = {
	dayId: number;
	// Only what goes home: the rest stays at the stand.
	picks: { itemId: number; staffId: number }[];
	// The first names of who takes something, for the toast.
	names: string[];
};

const arrangeNight = async ({ dayId, picks }: NightChoice): Promise<void> => {
	await getSupabase().rpc('arrange_night', {
		target_day: dayId,
		picks: picks.map((pick) => ({
			item_id: pick.itemId,
			staff_id: pick.staffId,
		})),
	}).throwOnError();
};

// Says who takes what home tonight, and tells them: "Laten weten" on Start on a con day.
export const useArrangeNight = () => useSave({
	save: arrangeNight,
	success: ({ names }) => {
		if (names.length === 0) {
			return 'Opgeslagen. Alles blijft vannacht op de stand.';
		}

		return `Opgeslagen. ${formatList(names)} ${names.length === 1 ? 'neemt' : 'nemen'} iets mee naar huis.`;
	},
	failure: 'Opslaan lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});
