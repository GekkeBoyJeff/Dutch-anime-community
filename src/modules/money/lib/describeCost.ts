// How costs are named and split: by category, by who paid them, and by the line of "Kosten" and "Jaaroverzicht" they
// belong to.

import type { CategoryColor } from '@/materials/dashboard/Category/Category';
import type { MoneyEvent } from '@/modules/money/data/moneyEvents';
import type { Enums } from '@/types/database.types';

export type CostCategory = Enums<'cost_category'>;

// The categories of a cost, each with its Dutch word and its colour. "Geld › Kosten", the cost form and the year
// overview show a category the same way everywhere.
//
// The categories of a cost, in the order of the form. The same category always has the same colour.
export const COST_CATEGORIES: Record<CostCategory, { label: string; color: CategoryColor }> = {
	print: {
		label: 'Print',
		color: 'teal',
	},
	material: {
		label: 'Materiaal',
		color: 'yellow',
	},
	stand_rent: {
		label: 'Standhuur',
		color: 'purple',
	},
	travel: {
		label: 'Reizen',
		color: 'blue',
	},
	transport: {
		label: 'Vervoer',
		color: 'grey',
	},
	prizes: {
		label: 'Prijzen',
		color: 'pink',
	},
	hosting: {
		label: 'Hosting',
		color: 'green',
	},
};

// Who paid a cost, for the choice "Alles · DAC-rekening · Declaraties" above the costs on "Geld › Kosten" and above one
// event's costs in Geld: DAC itself, from its account or in cash, or a member through a claim, which DAC paid back or
// still has to. Both lists split their rows the same way, and a claim still on its way counts as a claim, as a paid one
// does.
//
// The choice: every row, what DAC paid itself, or the claims.
export type CostPayerFilter = 'all' | 'dac' | 'claims';

// The choices in the order they stand, with their words on the screen.
export const COST_PAYER_FILTERS: { value: CostPayerFilter; label: string }[] = [
	{
		value: 'all',
		label: 'Alles',
	},
	{
		value: 'dac',
		label: 'DAC-rekening',
	},
	{
		value: 'claims',
		label: 'Declaraties',
	},
];

// Whether a row is in the choice: a claim (a paid one among the costs, or one still on its way) under "Declaraties",
// a cost DAC paid itself under "DAC-rekening", and both under "Alles".
export const isPaidBy = (isClaim: boolean, payer: CostPayerFilter): boolean => payer === 'all' || isClaim === (payer === 'claims');

// The key of "Algemeen", what is for no event: the line on "Kosten" and "Jaaroverzicht", and the choice "Algemeen" in
// the forms of a claim and an income.
export const GENERAL = 'general';

// GENERAL as the screen says it.
export const GENERAL_LABEL = 'Algemeen';

// The name of the event a cost or claim is for, or "Algemeen" for none or for one the viewer may not see.
export const getEventName = (eventId: number | null, events: Map<number, MoneyEvent>): string => (
	eventId === null ? GENERAL_LABEL : events.get(eventId)?.name ?? GENERAL_LABEL
);

export type CostGroupKey = typeof GENERAL | 'meetups' | `con-${string}`;

// One line: its key and its name on the screen.
type CostGroup = {
	key: CostGroupKey;
	label: string;
};

// The line a cost or claim belongs to on "Kosten" and "Jaaroverzicht": each con on its own line ("Dutch Comic Con
// winter"), every meetup and online evening together under "Meetups", and "Algemeen" for what is for no event (the DAC
// Krant, hosting). It gives the line's key, to add up and filter by, and its name on the screen. The bars and the list
// on "Kosten" and the lines of "Jaaroverzicht" must group the same way. A con's key is its name, so a con with the same
// name in another year stays the chosen filter on "Kosten" when the year changes.
export const getCostGroup = (eventId: number | null, events: Map<number, MoneyEvent>): CostGroup => {
	const event = eventId === null ? undefined : events.get(eventId);

	if (!event) {
		return {
			key: GENERAL,
			label: GENERAL_LABEL,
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
