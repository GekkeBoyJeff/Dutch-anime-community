// What: the coming events the signed-in member signed up for or waits for, as rows for EventList, as a query.
// Why: "Je evenementen" on "Jij › Overzicht" shows them. They are a part of the events list the pages of "Evenementen"
// load (eventsQuery), so the lines read the same ("Je bent aangemeld", "Wachtlijst · plek 3") and the list loads once.
// Use: const events = useQuery(myEventsQuery(own.id));

import { queryOptions } from '@tanstack/react-query';

import { eventsQuery, toEventListItem } from '@/lib/loadEvents';
import type { LoadedEvent } from '@/lib/loadEvents';
import type { EventListItem } from '@/materials/dashboard/EventList/EventList';

// The member's own coming events, out of every event.
const selectMyEvents = (events: LoadedEvent[]): EventListItem[] => {
	const myEvents = events.filter((event) => event.ownStatus !== undefined && !event.isPast);

	return myEvents.map((event) => toEventListItem(event, true));
};

// The events list under its own key ['events', 'list'], narrowed with `select` to the member's own coming events, so a
// save about events loads them again too.
export const myEventsQuery = (ownMemberId: number) => queryOptions({
	...eventsQuery(ownMemberId),
	select: selectMyEvents,
});
