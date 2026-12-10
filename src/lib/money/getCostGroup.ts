// What: the line a cost or claim belongs to on "Kosten" and "Jaaroverzicht": each con on its own line ("Dutch Comic
// Con winter"), every meetup and online evening together under "Meetups", and "Algemeen" for what is for no event (the
// DAC Krant, hosting). It gives the line's key, to add up and filter by, and its name on the screen.
// Why: the bars and the list on "Kosten" and the lines of "Jaaroverzicht" must group the same way. A con's key is its
// name, so a con with the same name in another year stays the chosen filter on "Kosten" when the year changes.
// Use: const group = getCostGroup(cost.event_id, events); group.key === 'general';

import type { MoneyEvent } from '@/data/money/moneyEvents';

export type CostGroupKey = 'general' | 'meetups' | `con-${string}`;

// One line: its key and its name on the screen.
type CostGroup = {
	key: CostGroupKey;
	label: string;
};

export const getCostGroup = (eventId: number | null, events: Map<number, MoneyEvent>): CostGroup => {
	const event = eventId === null ? undefined : events.get(eventId);

	if (!event) {
		return {
			key: 'general',
			label: 'Algemeen',
		};
	}

	if (event.kind !== 'con') {
		return {
			key: 'meetups',
			label: 'Meetups',
		};
	}

	return {
		key: `con-${event.name}`,
		label: event.name,
	};
};
