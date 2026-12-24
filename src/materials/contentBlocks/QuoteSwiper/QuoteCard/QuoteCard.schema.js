export const quoteCardSchema = {
	title: 'QuoteCard',
	type: 'object',
	additionalProperties: false,
	required: ['quote', 'member'],
	properties: {
		quote: {
			description: 'What the member said.',
			type: 'string',
		},
		member: {
			description: 'Who said it.\n\nThe member who said it.',
			type: 'object',
			additionalProperties: false,
			required: ['name'],
			properties: {
				name: {
					description: 'Their name, e.g. "Name Surname".',
					type: 'string',
				},
				detail: {
					description: 'How long they are a member and how often they came by the stand, e.g. "Lid sinds 2019 · 12 keer bij de stand".',
					type: 'string',
				},
			},
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
