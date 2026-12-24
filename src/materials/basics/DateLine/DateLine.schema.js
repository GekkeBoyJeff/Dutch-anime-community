export const dateLineSchema = {
	title: 'DateLine',
	type: 'object',
	additionalProperties: false,
	required: ['date'],
	properties: {
		date: {
			description: 'The date, written out like in a programme: \'21 november\', or \'Morgen\' when it is tomorrow.',
			type: 'string',
		},
		day: {
			description: 'The day of the week, shown lighter after a slash: \'zaterdag\'.',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
