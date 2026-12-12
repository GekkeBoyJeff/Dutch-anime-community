// The coming events the signed-in member signed up for or waits for, for "Je evenementen" on "Jij › Overzicht". They
// are the events list the pages of "Evenementen" load, under the same key and narrowed with `select`, so the lines read
// the same ("Je bent aangemeld", "Wachtlijst · plek 3"), the list loads once, and a save about events loads them again
// too.

import { queryOptions } from '@tanstack/react-query';

import { eventsQuery, toEventListItem } from '@/data/events/events';
import type { LoadedEvent } from '@/data/events/events';
import type { EventListItem } from '@/materials/dashboard/EventList/EventList';

// The member's own coming events, out of every event.
const selectOwnEvents = (events: LoadedEvent[]): EventListItem[] => {
	const ownComingEvents = events.filter((event) => event.ownStatus !== undefined && !event.isPast);

	return ownComingEvents.map((event) => toEventListItem(event, true));
};

// The events list narrowed with `select` to the member's own coming events, as rows for EventList.
export const ownEventsQuery = (ownMemberId: number) => queryOptions({
	...eventsQuery(ownMemberId),
	select: selectOwnEvents,
});
