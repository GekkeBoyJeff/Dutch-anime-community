import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';

export const checkboxSchema = {
	title: 'Checkbox',
	type: 'object',
	additionalProperties: false,
	properties: {
		name: {
			description: 'The key the checkbox is submitted under in a form; a CheckboxGroup passes it.',
			type: 'string',
		},
		checked: {
			description: 'Whether it is ticked; left out inside a CheckboxGroup, which keeps the ticked values itself.',
			type: 'boolean',
		},
		onCheckedChange: {
			description: 'Called with the new ticked state when it is toggled; defaults to none (a locked box).',
			kind: 'function',
		},
		indeterminate: {
			description: 'Shows a dash: neither ticked nor unticked, e.g. for "select all" when only some are selected. Defaults to false.',
			type: 'boolean',
		},
		isLocked: {
			description: 'Shows a lock and keeps the box as it is: it belongs to someone else, or the roster is fixed. Ticked or not, it still shows which. Defaults to false.',
			type: 'boolean',
		},
		value: {
			description: 'The value submitted when ticked; a CheckboxGroup passes it. Defaults to "on".',
			type: 'string',
		},
		disabled: {
			description: 'Blocks interaction and dims the box; defaults to false.',
			type: 'boolean',
		},
		variant: {
			description: 'The look of a checkbox with a label (see CheckboxVariant). Defaults to default.\n\nHow a checkbox with a label looks: default: the box with its label beside it, and an optional detail such as a count at the end, small and grey. row: a selectable row in a list, for doing many at once (paying out several declarations): the box, a title with a line under it, and an optional detail such as an amount at the end. A row that cannot be selected is disabled and says why in its line ("Je eigen declaratie. Iemand anders betaalt hem uit."). card: an option card, one of a few choices to tick ("Wat heb je gedaan?"): the box and its label in a card with a line around it, a firm ink line once it is ticked, like RadioGroup\'s card. The whole card can be tapped.',
			enum: ['default', 'row', 'card'],
		},
		size: {
			description: 'How large a checkbox with a label is (see CheckboxSize). Defaults to default.\n\nHow large a checkbox with a label is: default, or small for a dense popup such as the Filter of a list, with smaller type and less room around a row.',
			enum: ['default', 'small'],
		},
		boxPosition: {
			description: 'On which side of its label the box of a card stands (see CheckboxBoxPosition). Defaults to start.\n\nOn which side of its label the box of a card stands: before it, or at the end of the card, where the label and a face come first, such as who to plan in a block.',
			enum: ['start', 'end'],
		},
		label: {
			description: 'The text beside the box; leave it out for just the box.',
			type: 'string',
		},
		avatar: {
			...avatarSchema,
			description: 'A member\'s face before the label, such as one of the people to choose.',
		},
		description: {
			description: 'A line under the label; on a disabled row, why it cannot be selected.',
			type: 'string',
		},
		detail: {
			description: 'A short text at the end, such as an amount ("€ 18,40") or how many rows a filter matches; defaults to none.',
			type: 'string',
		},
		ariaLabel: {
			description: 'Accessible name, needed when there is no visible label.',
			type: 'string',
		},
		className: {
			description: 'Extra classes on the root element: the label, or the box when there is no label.',
			type: 'string',
		},
	},
};
