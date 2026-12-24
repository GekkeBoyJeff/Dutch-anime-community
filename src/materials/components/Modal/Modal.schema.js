import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const modalSchema = {
	title: 'Modal',
	type: 'object',
	additionalProperties: false,
	required: ['open', 'title', 'onClose'],
	properties: {
		open: {
			description: 'Whether it is open. The parent keeps track of it.',
			type: 'boolean',
		},
		title: {
			description: 'The question or the action, as the heading ("Samen naar de bios verwijderen?"), or for a drawer what you are adding ("Kosten toevoegen").',
			type: 'string',
		},
		text: {
			description: 'The line under the title that says what happens next. Every dialog has one: it is there for a decision that needs a second look. A drawer may leave it out, or say where the new row ends up ("Geld › Kosten"). Defaults to none.',
			type: 'string',
		},
		avatar: {
			...avatarSchema,
			description: 'The face of the one person the dialog is about, large above the title, which centres the head: someone at a con.',
		},
		children: {
			description: 'What the decision needs, between the title and the buttons: a field, the facts it affects. In a drawer, the form; it scrolls between the heading and the buttons when it is taller than the screen. Its parts stack with the dialog\'s own space between them: put them in directly, not in a wrapper of your own. Without it, a dialog with a cancel button and a main one is a yes/no question.',
			kind: 'node',
		},
		variant: {
			description: '\'danger\' makes the main button red, for a dialog that removes or rejects something. Defaults to \'default\'.',
			enum: ['default', 'danger'],
		},
		size: {
			description: '\'wide\' gives a dialog with a row of choice cards more room, such as the kinds of question in "Vraag toevoegen". Defaults to \'default\'.',
			enum: ['default', 'wide'],
		},
		isDrawer: {
			description: 'Slides in from the right over a list, with a body that scrolls, for a form you fill without leaving the list (a cost in "Geld › Kosten"): the list stays visible behind it, so you see where the new row will land. Defaults to false.',
			type: 'boolean',
		},
		confirmLabel: {
			description: 'The text of the main button ("Publiceren", "Verwijderen"). Defaults to none: what the dialog holds acts by itself (a "Tellen" on each row), so it has no buttons of its own and closes with its cross. On a phone it stands on top.',
			type: 'string',
		},
		confirmIcon: {
			...iconSchema.properties.name,
			description: 'An icon after the text of the main button, such as a paper plane on "Versturen".',
		},
		isConfirmDisabled: {
			description: 'Keeps the main button from being pressed until the decision is complete, e.g. until "VERWIJDEREN" is typed. Defaults to false.',
			type: 'boolean',
		},
		isConfirmPending: {
			description: 'Shows a spinner on the main button while its save runs, so it cannot be pressed twice. Defaults to false.',
			type: 'boolean',
		},
		cancelLabel: {
			description: 'The text of the button that closes the dialog without doing anything. Defaults to \'Annuleren\'. Empty for a dialog whose main button is the only way on, such as "Terug naar bewerken". On a phone it stands at the bottom.',
			type: 'string',
		},
		action: {
			...buttonSchema,
			description: 'One more way out, between the cancel button and the main one, such as "Niet opslaan" beside "Verder bewerken" and "Opslaan", in the look it names (\'outline-danger\' for one that throws something away).',
		},
		onConfirm: {
			description: 'Called when the main button is pressed. The dialog stays open until the parent closes it.',
			kind: 'function',
		},
		onClose: {
			description: 'Called when it closes: the cross, the cancel button, Escape, a click beside it or, on a phone, a swipe down.',
			kind: 'function',
		},
		className: {
			description: 'Extra class names on the dialog, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
