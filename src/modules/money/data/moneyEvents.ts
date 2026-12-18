// The events as Geld and a member's own claims show them beside costs, incomes and claims: their name, kind, days and
// photo. Which events come back is decided by RLS on events.

import { queryOptions } from '@tanstack/react-query';

import { eventChoicesQuery } from '@/modules/events/data/eventChoices';
import { getEventPhotoUrl } from '@/modules/events/data/eventPhotos';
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

// The events as Geld shows them, by id, from the list of every event (eventChoicesQuery), newest first.
export const moneyEventsQuery = () => queryOptions({
	...eventChoicesQuery(),
	select: (rows) => new Map(rows.map((event) => [
		event.id,
		{
			id: event.id,
			name: event.name,
			kind: event.kind,
			startsAt: new Date(event.starts_at),
			endsAt: event.ends_at ? new Date(event.ends_at) : undefined,
			photoUrl: event.photo_path ? getEventPhotoUrl(event.photo_path) : undefined,
		} satisfies MoneyEvent,
	])),
});
