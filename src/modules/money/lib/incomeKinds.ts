// What: the kinds of income, each with its Dutch word, its word in the year overview and its colour.
// Why: "Geld › Inkomsten", the income form and the year overview show a kind the same way everywhere.
// Use: INCOME_KINDS[income.kind].label

import type { CategoryColor } from '@/materials/dashboard/Category/Category';
import type { Enums } from '@/types/database.types';

export type IncomeKind = Enums<'income_kind'>;

// The kinds of income, as a category and as a line of the year overview.
export const INCOME_KINDS: Record<IncomeKind, { label: string; yearLabel: string; color: CategoryColor }> = {
	kofi: {
		label: 'Ko-fi',
		yearLabel: 'Donaties via Ko-fi',
		color: 'pink',
	},
	sale: {
		label: 'Verkoop',
		yearLabel: 'Verkoop',
		color: 'yellow',
	},
	sponsor: {
		label: 'Sponsor',
		yearLabel: 'Sponsors en advertenties',
		color: 'purple',
	},
	contribution: {
		label: 'Bijdrage',
		yearLabel: 'Bijdragen',
		color: 'teal',
	},
	other: {
		label: 'Anders',
		yearLabel: 'Anders',
		color: 'light-grey',
	},
};
