import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { buttonSchema } from '@/materials/basics/Button/Button.schema';

export const popoverSchema = {
	title: 'Popover',
	type: 'object',
	additionalProperties: false,
	required: ['open', 'onOpenChange', 'trigger', 'title', 'children'],
	properties: {
		open: {
			description: 'Whether the panel is open. The parent keeps track of it, so the page can also open or close it itself.',
			type: 'boolean',
		},
		onOpenChange: {
			description: 'Called with whether the panel opens or closes: its button, "Annuleren", Escape, a click beside it or, on a phone, a swipe down.',
			kind: 'function',
		},
		trigger: {
			description: 'The one element that opens the panel, such as a tool in a bar: Base UI gives it the panel\'s behaviour, and the panel opens under it.',
			kind: 'node',
		},
		title: {
			description: 'The heading of the panel ("Link"), or the name of the person it is about.',
			type: 'string',
		},
		text: {
			description: 'A line under the title, such as the mail address of that person.',
			type: 'string',
		},
		avatar: {
			...avatarSchema,
			description: 'The face of the one person the panel is about, before the title; on a phone large above it, as in Modal. Defaults to none.',
		},
		children: {
			description: 'The fields, or what it shows, between the title and the buttons. They stack with the panel\'s own space between them: put them in directly, not in a wrapper of your own.',
			kind: 'node',
		},
		confirmLabel: {
			description: 'The text of the main button ("Toevoegen"). Defaults to none: the panel only shows what it holds, without buttons, and closes with Escape, a click beside it or, on a phone, the sheet\'s cross.',
			type: 'string',
		},
		isConfirmDisabled: {
			description: 'Keeps the main button from being pressed until the fields are complete. Defaults to false.',
			type: 'boolean',
		},
		isConfirmPending: {
			description: 'Shows a spinner on the main button while its save runs, so it cannot be pressed twice. Defaults to false.',
			type: 'boolean',
		},
		onConfirm: {
			description: 'Called when the main button is pressed. The panel stays open until the parent closes it.',
			kind: 'function',
		},
		cancelLabel: {
			description: 'The text of the button beside the main one that closes the panel and does nothing more. Defaults to \'Annuleren\'. Empty for a panel whose fields change things as they are used, so its main button only closes it ("Klaar").',
			type: 'string',
		},
		action: {
			...buttonSchema,
			description: 'One more button, at the start of the row of buttons ("Regel weghalen"); on a phone under the fields, where a dialog keeps such a button.',
		},
		note: {
			description: 'A short text at the start of the row of buttons, such as how many rows are ticked ("2 gekozen"); not on a phone, whose sheet has the buttons alone.',
			type: 'string',
		},
		variant: {
			description: 'The look of the panel (see PopoverVariant). Defaults to panel.\n\nHow the panel looks: panel: the title as a heading over fields, with room around them. list: a list to choose from, as wide as its button: the title small and grey over the rows, which run almost to the panel\'s edge, and the buttons under a line.',
			enum: ['panel', 'list'],
		},
		className: {
			description: 'Extra class names on the panel and on the sheet, for the consumer\'s own styling of what it puts in.',
			type: 'string',
		},
	},
};
