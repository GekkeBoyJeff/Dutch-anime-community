import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const emptyStateSchema = {
	title: 'EmptyState',
	type: 'object',
	additionalProperties: false,
	required: ['text'],
	properties: {
		text: {
			description: 'The text, under the title when there is one ("Nieuwe aanvragen komen hier te staan.").',
			type: 'string',
		},
		title: {
			description: 'A short title above the text ("Niets dat op je wacht").',
			type: 'string',
		},
		amelia: {
			description: 'Amelia above the text (see EmptyStateAmelia), for a list that is empty or a task that is done.\n\nWhich drawing of Amelia, the DAC mascot, stands above the text: peeking over the edge when nothing waits, waving when something is done.',
			enum: ['peeking', 'waving'],
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon in a small square above the text, for a quiet empty part of a card ("Nog geen notities"). Ignored when Amelia is there.',
		},
		action: {
			...buttonSchema,
			description: 'One button under the text, such as "Notitie maken" or "Naar Start".',
		},
		size: {
			description: 'How much room it takes (see EmptyStateSize). Defaults to \'default\'.\n\nHow much room it takes: \'default\' inside a card or under a list; \'page\' fills the page, when the message is the whole page (a page you have no access to, a survey that is closed).',
			enum: ['default', 'page'],
		},
	},
};
