// The programme of an event: adding or changing a part, moving it up or down, and removing it. The event team changes
// it (RLS).

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getSupabase } from '@/lib/supabase';
import { notify } from '@/materials/components/Notification/Notification';
import type { Tables } from '@/types/database.types';

import { useSave } from '../../_data/useSave';

// The columns of a part that the dialog fills in.
type ProgrammeItemFields = {
	starts_at: string;
	duration_minutes: number | null;
	title: string;
	note: string | null;
	host_member_id: number | null;
};

// A part to save: the id of the one to change, or none for a new one, the event, and its fields.
type ProgrammeItemSave = {
	id?: number;
	eventId: number;
	fields: ProgrammeItemFields;
};

const saveProgrammeItem = async ({ id, eventId, fields }: ProgrammeItemSave): Promise<void> => {
	if (id === undefined) {
		await getSupabase().from('programme_items').insert({
			...fields,
			event_id: eventId,
		}).throwOnError();

		return;
	}

	await getSupabase().from('programme_items').update(fields).eq('id', id).throwOnError();
};

// Adds a part or changes one: the form on an event's "Programma" tab.
export const useSaveProgrammeItem = () => useSave({
	save: saveProgrammeItem,
	success: ({ id }) => (id === undefined ? 'Het onderdeel staat in het programma.' : 'Het onderdeel is aangepast.'),
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});

// The part that moves, and the neighbour it swaps places with.
type ProgrammeMove = {
	item: Tables<'programme_items'>;
	other: Tables<'programme_items'>;
};

const moveProgrammeItem = async ({ item, other }: ProgrammeMove): Promise<void> => {
	await getSupabase().from('programme_items').update({ starts_at: other.starts_at }).eq('id', item.id).throwOnError();
	await getSupabase().from('programme_items').update({ starts_at: item.starts_at }).eq('id', other.id).throwOnError();
};

// Moves a part one place up or down by swapping its time with its neighbour's, so the times stay in order: "Eerder" and
// "Later" in the ⋯ menu of a part. The two parts are saved one after the other, so after a failure of the second the
// event loads again too: the first has moved.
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

const removeProgrammeItem = async (item: Tables<'programme_items'>): Promise<void> => {
	await getSupabase().from('programme_items').delete().eq('id', item.id).throwOnError();
};

// Removes a part: "Weghalen" in the ⋯ menu of a part.
export const useRemoveProgrammeItem = () => useSave({
	save: removeProgrammeItem,
	success: (item) => `${item.title} is uit het programma.`,
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
});
