// What: the choices of a field that takes an event or none: "Geen evenement" first, then the events in their order.
// Why: a photo in the library and a news post can both belong to an event.
// Use: <Select items={buildEventItems(events)} … />, where an empty value means none

import type { SelectOption } from '@/materials/forms/Select/Select';

// An event with how the field names it: its name, or its name with its days.
type EventChoice = {
	id: number;
	label: string;
};

export const buildEventItems = (events: EventChoice[]): SelectOption[] => [
	{
		value: '',
		label: 'Geen evenement',
	},
	...events.map((event) => ({
		value: String(event.id),
		label: event.label,
	})),
];
