export const dateTileSchema = {
	title: 'DateTile',
	type: 'object',
	additionalProperties: false,
	required: ['day', 'month'],
	properties: {
		day: {
			description: 'The day of the month: \'21\'.',
			type: 'string',
		},
		month: {
			description: 'The month, short: \'nov\'. It shows in capitals.',
			type: 'string',
		},
		weekday: {
			description: 'The day of the week, short: \'za\'. Shown above the day when given.',
			type: 'string',
		},
		isMonthFirst: {
			description: 'Puts the month above the day ("JAN 17"), as beside the date on an event\'s own page. Defaults to false: the day on top, as in a list.',
			type: 'boolean',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
