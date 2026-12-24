import { actionsSchema } from '@/materials/basics/Actions/Actions.schema';

export const noteSchema = {
	title: 'Note',
	type: 'object',
	additionalProperties: false,
	required: ['title'],
	properties: {
		title: {
			description: 'The short title: \'Rollen worden gevraagd, niet verdiend\'.',
			type: 'string',
		},
		text: {
			description: 'One or two sentences under it.',
			type: 'string',
		},
		action: {
			...actionsSchema.properties.actions.items,
			description: 'Where the note leads: its words and url, and for a button its look (outline by default) and icon. Leave it out for a note without a way on, as one filled in the page editor before its button is.',
		},
		actionStyle: {
			description: 'How the action looks: a button, or a text link with an arrow for a quieter note, such as "Ook een verhaal?" under the stories. Defaults to \'button\'.',
			enum: ['button', 'link'],
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
