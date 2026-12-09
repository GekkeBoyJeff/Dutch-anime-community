// What: loads an event's "Kosten" tab as a query: its costs and claims, what the event before it of the same kind cost
// (a con compares with the con before it), and the events a cost can be booked on.
// Why: the tab loads itself, beside the event the page loads, so a failure shows a retry in the tab and leaves the rest
// of the page. The costs of the event before it are read the same way as this event's (loadEventCosts).
// Use: const costsTab = useQuery(eventCostsTabQuery(loadedEvent.event));

import { queryOptions } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import type { EventRow } from '@/lib/loadEvents';
import { moneyEventsQuery } from '@/lib/loadMoney';
import type { MoneyEvent } from '@/lib/loadMoney';

import { loadEventCosts, loadPreviousEvent } from './loadEventCosts';
import type { EventCosts } from './loadEventCosts';

// Everything the tab shows.
type EventCostsTab = {
	costs: EventCosts;
	// The event before it of the same kind, with what it cost. Defaults to none: the first of its kind.
	previous?: {
		name: string;
		totalCents: number;
	};
	// The events a cost can be booked on, for "Kosten toevoegen".
	events: Map<number, MoneyEvent>;
};

const loadEventCostsTab = async (event: EventRow, client: QueryClient): Promise<EventCostsTab> => {
	const [costs, events, previousEvent] = await Promise.all([
		loadEventCosts(event.id),
		client.fetchQuery(moneyEventsQuery()),
		loadPreviousEvent(event),
	]);

	if (!previousEvent) {
		return {
			costs,
			events,
		};
	}

	const previousCosts = await loadEventCosts(previousEvent.id);

	return {
		costs,
		previous: {
			name: previousEvent.name,
			totalCents: previousCosts.totalCents,
		},
		events,
	};
};

// The tab under ['events', eventId, 'costs'], so a saved cost, which loads the events again, loads it too.
export const eventCostsTabQuery = (event: EventRow) => queryOptions({
	queryKey: ['events', event.id, 'costs'],
	queryFn: ({ client }) => loadEventCostsTab(event, client),
});
