// What: loads the coming events the signed-in member signed up for or waits for, as rows for EventList, as a query.
// Why: "Je evenementen" on "Jij › Overzicht" shows them. They come from the same loader as the pages of "Evenementen",
// so the lines read the same ("Je bent aangemeld", "Wachtlijst · plek 3").
// Use: const events = useQuery(myEventsQuery());

import { queryOptions } from '@tanstack/react-query';

import { loadEvents, toEventListItem } from '@/lib/loadEvents';
import type { EventListItem } from '@/materials/dashboard/EventList/EventList';

const loadMyEvents = async (): Promise<EventListItem[]> => {
	const events = await loadEvents();
	const myEvents = events.filter((event) => event.ownStatus !== undefined && !event.isPast);

	return myEvents.map((event) => toEventListItem(event, true));
};

// The member's own events under the key ['events', 'mine'], so a save about events loads them again too.
export const myEventsQuery = () => queryOptions({
	queryKey: ['events', 'mine'],
	queryFn: loadMyEvents,
});
