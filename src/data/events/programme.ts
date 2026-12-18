// The programme of an event: the parts the signed-in member hosts, adding or changing a part, moving it up or down, and
// removing it. The programme of a published event is for everyone; the event team changes it (RLS).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import type { Tables } from '@/types/database.types';

const loadHostedProgramme = async (ownMemberId: number) => {
	const { data } = await getSupabase()
		.from('programme_items')
		.select('event_id, starts_at')
		.eq('host_member_id', ownMemberId)
		.order('day', { nullsFirst: true })
		.order('starts_at')
		.throwOnError();

	return data;
};

// The parts of the programme the member hosts, each with its event and starting time, earliest first, for "Van jou" on
// the leaders' "Start". Every save about the programme loads it again with everything under 'events'.
export const hostedProgrammeQuery = (ownMemberId: number) => queryOptions({
	queryKey: ['events', 'hosted-programme'],
	queryFn: () => loadHostedProgramme(ownMemberId),
});

// The columns of a part that the dialog fills in.
type ProgrammeItemFields = {
	// The day of the con it is on; null for an event that is no con.
	day: string | null;
	// Whether only the con's staff and the event team read it.
	is_staff_only: boolean;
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
export const useMoveProgrammeItem = () => useSave({
	save: moveProgrammeItem,
	failure: 'Dat lukte niet. Probeer het opnieuw.',
	refresh: [['events']],
	refreshAfterFailure: true,
});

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
