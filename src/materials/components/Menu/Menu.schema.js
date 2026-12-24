import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

const menuItemSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['label'],
	properties: {
		label: {
			description: 'The visible text ("Aanpassen"). In a choice it is also the value that is picked.',
			type: 'string',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon before the text; on a tile when the item has a description.',
		},
		color: {
			description: 'A colour (#rrggbb), shown as a round swatch in place of the icon and the text, for a choice of colours: a menu whose items have one lays them out as a grid of swatches. The text is then only read out by screen readers. Leave it out for anything else.',
			type: 'string',
		},
		description: {
			description: 'A line under the text on what the item does ("Bij Informatie van Zomer 2027").',
			type: 'string',
		},
		count: {
			description: 'How many things wait behind the item, beside its name ("Concepten 1"). Leave it out when nothing waits.',
			type: 'number',
		},
		checked: {
			description: 'Makes the item a setting that is on or off, with a switch at its end that shows which; choosing it calls onClick, which flips the setting. The menu stays open, so the switch is seen to move. Defaults to none: an action.',
			type: 'boolean',
		},
		isDanger: {
			description: 'Shows the item in red, for the last item when it removes something ("Verwijderen").',
			type: 'boolean',
		},
		disabled: {
			description: 'Shows the item greyed out and not clickable, such as "Omlaag" on the last row. Defaults to false.',
			type: 'boolean',
		},
		shortcut: {
			description: 'The key that does the same, shown in grey on the right ("⌘D"). Leave it out when there is none.',
			type: 'string',
		},
		url: {
			description: 'Where the item goes: it is then a link, so a middle click opens it in a new tab and hovering shows its address. Defaults to none: an action with onClick.',
			type: 'string',
		},
		onClick: {
			description: 'Called when the item is chosen.',
			kind: 'function',
		},
	},
};

export const menuSchema = {
	title: 'Menu',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The items, top to bottom.',
			type: 'array',
			items: menuItemSchema,
		},
		value: {
			description: 'Makes the menu a choice: the label of the picked item, which gets a tick ("Lezen").',
			type: 'string',
		},
		heading: {
			description: 'A small heading above the items, which says what is chosen ("Afsluiting van deze mail") or where the actions work ("Toevoegen aan pagina 3").',
			type: 'string',
		},
		actions: {
			description: 'More actions and links after the items, below a line ("Aanpassen in deze mail").',
			type: 'array',
			items: menuItemSchema,
		},
		caption: {
			description: 'A grey line at the bottom, below a line, on what the menu holds ("Alleen de mailboxen die je hebt"). Defaults to none.',
			type: 'string',
		},
		children: {
			description: 'The one element that opens the menu, such as a cell of a table: Base UI gives it the menu\'s behaviour. Defaults to the round ⋯ button.',
			kind: 'node',
		},
		triggerLabel: {
			description: 'The screen-reader name of the round ⋯ button. Defaults to \'Meer acties\'.',
			type: 'string',
		},
		open: {
			description: 'Whether it is open, when the parent keeps track of that. Leave it out to let the menu track it.',
			type: 'boolean',
		},
		onValueChange: {
			description: 'Called with the label of the item picked in a choice.',
			kind: 'function',
		},
		onOpenChange: {
			description: 'Called with the new state every time it opens or closes.',
			kind: 'function',
		},
		isAtPointer: {
			description: 'Opens the list with its top-left corner on the trigger, without a gap, like the menu of a right-click: for a menu at the pointer, whose trigger is an empty point there. It turns left or upwards only where there is no room. Defaults to false.',
			type: 'boolean',
		},
		isSheet: {
			description: 'Opens the menu as a sheet from the bottom instead of a list under its trigger: the same heading, items, actions and caption, each item a larger row, and "Annuleren" under them. For a menu on a phone, whose page passes whether it is on one, such as the ⋯ of an open conversation or the choice of a closing. Defaults to false.',
			type: 'boolean',
		},
	},
};
