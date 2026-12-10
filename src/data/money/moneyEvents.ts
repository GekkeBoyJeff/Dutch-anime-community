// The events as Geld and a member's own claims show them beside costs, incomes and claims: their name, kind, days and
// photo. Which events come back is decided by RLS on events.

import { queryOptions } from '@tanstack/react-query';

import { getEventPhotoUrl } from '@/data/events/events';
import { getSupabase } from '@/data/supabase';
import type { Enums } from '@/types/database.types';

// An event as Geld shows it: its name, and its kind to put meetups and online evenings together; its days and photo
// for the head of its own costs.
export type MoneyEvent = {
	id: number;
	name: string;
	kind: Enums<'event_kind'>;
	startsAt: Date;
	// When it ends, if it has an end: a con over two days ends on the second.
	endsAt?: Date;
	photoUrl?: string;
};

// The events Geld can book money on, newest first. Every signed-in member reads the published ones; the event team
// also reads drafts.
export const loadMoneyEvents = async (): Promise<Map<number, MoneyEvent>> => {
	const { data, error } = await getSupabase()
		.from('events')
		.select('id, name, kind, starts_at, ends_at, photo_path')
		.order('starts_at', { ascending: false });

	if (error) {
		throw error;
	}

	return new Map(data.map((event) => [
		event.id,
		{
			id: event.id,
			name: event.name,
			kind: event.kind,
			startsAt: new Date(event.starts_at),
			endsAt: event.ends_at ? new Date(event.ends_at) : undefined,
			photoUrl: event.photo_path ? getEventPhotoUrl(event.photo_path) : undefined,
		},
	]));
};

// The events under the key ['money', 'events'], one list for every page of Geld that needs them all: "Kosten" and
// "Jaaroverzicht" frame it, and the loaders of "Inkomsten" and one event's costs take it with client.fetchQuery, so
// moving between those pages loads it once.
export const moneyEventsQuery = () => queryOptions({
	queryKey: ['money', 'events'],
	queryFn: loadMoneyEvents,
});
