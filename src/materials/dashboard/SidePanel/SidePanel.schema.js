import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';

export const sidePanelSchema = {
	title: 'SidePanel',
	type: 'object',
	additionalProperties: false,
	required: ['title', 'text', 'children'],
	properties: {
		title: {
			description: 'What it is about ("Zondag 14:00 – 16:00", "€ 18,99").',
			type: 'string',
		},
		text: {
			description: 'The line under the title ("2 van min. 3 · nog 1 nodig").',
			type: 'string',
		},
		tag: {
			...tagSchema,
			description: 'A tag beside the title ("1 tekort", "Vraag"); not on the sheet, where the line says it.',
		},
		children: {
			description: 'What the decision needs: who to choose from, what it would leave, a field. They stack with the panel\'s own space between them: put them in directly, not in a wrapper of your own.',
			kind: 'node',
		},
		confirmLabel: {
			description: 'The text of the main button ("Inplannen"). Defaults to none: there is nothing to decide, only to look at.',
			type: 'string',
		},
		isConfirmDisabled: {
			description: 'Keeps the main button from being pressed until something is chosen.',
			type: 'boolean',
		},
		isConfirmPending: {
			description: 'Shows a spinner on the main button while its save runs.',
			type: 'boolean',
		},
		isSaving: {
			description: 'A save runs that started from what the panel holds, such as the × that takes someone out of a block: as a sheet it cannot be closed while it is true, as in Modal. Defaults to false.',
			type: 'boolean',
		},
		onConfirm: {
			description: 'Called when the main button is pressed. One that saves returns its save, as in Modal: as a sheet it stays open until that save is done.',
			kind: 'function',
		},
		action: {
			...buttonSchema,
			description: 'The other way to decide, beside the main button ("Laten staan"). An `onClick` that saves returns its save, as `onConfirm` does.',
		},
		isSheet: {
			description: 'Shows it as a sheet instead of a card: the page passes whether its screen has no room for the panel beside its list.',
			type: 'boolean',
		},
		onClose: {
			description: 'Called when the sheet closes; the card beside the list stays. Defaults to none: a panel that is never a sheet.',
			kind: 'function',
		},
		className: {
			description: 'Extra class names on the panel and on the sheet, for the consumer\'s own styling of what it puts in.',
			type: 'string',
		},
	},
};
