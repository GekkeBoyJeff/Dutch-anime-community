// The programme of an event: loading it, the parts the signed-in member hosts, a part as a form holds it and as it is stored, adding
// or changing a part, moving it up or down, and removing it. The programme of a published event is for everyone; the event team changes it (RLS).

import { queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import { useSave } from '@/data/useSave';
import { addMinutes, countMinutesUntil } from '@/modules/events/lib/calculateConDay';
import { orderProgramme } from '@/modules/events/lib/orderProgramme';
import type { Tables } from '@/types/database.types';

// One part of an event's programme as its form holds it (ProgrammePartFields): when, what, where, for whom and its
// host. toProgrammePartValue makes it from a saved row, and buildProgrammeRow makes the row to save from it.
export type ProgrammePartValue = {
	// From when ("13:00"), or empty while none is chosen. On a con a time before six is in the night after its day.
	startsAt: string;
	// Until when ("13:30"), or empty when nobody said.
	endsAt: string;
	// What happens ("Meet & greet").
	title: string;
	// Where it takes place ("Zaal 2"), or empty.
	place: string;
	// Whether only the con's staff and the event team see it, such as setting up.
	isStaffOnly: boolean;
	// The member who hosts it.
	host?: {
		id: number;
		name: string;
	};
};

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

// Loads the programme of one event, its parts in the order they happen.
export const loadProgramme = async (eventId: number): Promise<Tables<'programme_items'>[]> => {
	const { data } = await getSupabase().from('programme_items').select('*').eq('event_id', eventId).order('id').throwOnError();

	return orderProgramme(data);
};

// A saved part as the fields of a form hold it. A host whose name is not known stays the host.
export const toProgrammePartValue = (item: Tables<'programme_items'>, hostNames: Map<number, string>): ProgrammePartValue => {
	const startsAt = item.starts_at.slice(0, 5);
	const hostId = item.host_member_id;

	return {
		startsAt,
		endsAt: item.duration_minutes === null ? '' : addMinutes(startsAt, item.duration_minutes),
		title: item.title,
		place: item.note ?? '',
		isStaffOnly: item.is_staff_only,
		host: hostId === null
			? undefined
			: {
				id: hostId,
				name: hostNames.get(hostId) ?? 'Een lid',
			},
	};
};

// The columns of a part, from what the fields of a form hold.
export const buildProgrammeRow = (value: ProgrammePartValue) => ({
	starts_at: value.startsAt,
	duration_minutes: value.endsAt ? countMinutesUntil(value.startsAt, value.endsAt) : null,
	title: value.title.trim(),
	note: value.place.trim() || null,
	is_staff_only: value.isStaffOnly,
	host_member_id: value.host?.id ?? null,
});

// A part to save: the id of the one to change, or none for a new one, the event, the day of the con it is on (null for
// every day, or an event that is no con), and what its fields hold.
type ProgrammeItemSave = {
	id?: number;
	eventId: number;
	day: string | null;
	value: ProgrammePartValue;
};

const saveProgrammeItem = async ({ id, eventId, day, value }: ProgrammeItemSave): Promise<void> => {
	const fields = {
		...buildProgrammeRow(value),
		day,
	};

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
