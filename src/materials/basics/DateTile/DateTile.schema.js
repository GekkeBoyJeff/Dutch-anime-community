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
	},
};
