// What: the categories of a cost, each with its Dutch word and its colour.
// Why: "Geld › Kosten", the cost form and the year overview show a category the same way everywhere.
// Use: COST_CATEGORIES[cost.category].label

import type { CategoryColor } from '@/materials/dashboard/Category/Category';
import type { Enums } from '@/types/database.types';

export type CostCategory = Enums<'cost_category'>;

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
