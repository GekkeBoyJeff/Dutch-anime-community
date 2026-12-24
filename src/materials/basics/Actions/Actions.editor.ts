// The fields of one button of a row of buttons in the page editor, after its words and its address: its look, out of
// all six, and its icon. Every list of buttons ("Knoppen") ends its items with these two, so a button can be changed the
// same way in every block.

import type { ButtonVariant } from '@/materials/basics/Button/Button';
import type { BlockField } from '@/modules/content/lib/blockEditor';

// The six looks of a button (see ButtonVariant), shown by the names the design system gives them.
const VARIANTS: ButtonVariant[] = ['primary', 'secondary', 'outline', 'outline-on-photo', 'discord', 'danger'];

// The look, in a list that opens, and the icon of one button. defaultVariant is the look of a button that sets none: the defaultVariant its
// block hands to Actions ('secondary' on the Hero, 'primary' everywhere else), so "Soort" shows what the site shows. A
// new button starts with an arrow.
export const createButtonLookFields = (defaultVariant: ButtonVariant): BlockField[] => [
	{
		kind: 'choice',
		path: 'variant',
		label: 'Soort',
		items: VARIANTS.map((variant) => ({
			value: variant,
			label: variant,
		})),
		defaultValue: defaultVariant,
		isDropdown: true,
	},
	{
		kind: 'icon',
		path: 'icon',
		label: 'Icoon',
		startValue: 'arrow-right',
	},
];

// The list "Knoppen", stored as the prop actions: per button its words, its address, and its look and icon, with
// defaultVariant as above.
export const createActionsField = (defaultVariant: ButtonVariant): BlockField => ({
	kind: 'list',
	path: 'actions',
	label: 'Knoppen',
	noun: ['knop', 'knoppen'],
	fields: [
		{
			kind: 'text',
			path: 'value',
			label: 'Tekst',
			max: 30,
		},
		{
			kind: 'address',
			path: 'url',
			label: 'Naar',
		},
		...createButtonLookFields(defaultVariant),
	],
});
