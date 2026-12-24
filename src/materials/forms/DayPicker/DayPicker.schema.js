export const dayPickerSchema = {
	title: 'DayPicker',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'mode', 'ariaLabel', 'onValueChange'],
	properties: {
		value: {
			description: 'The days picked, as the database writes a date ("2027-12-11"): one, or the first and the last of a stretch.',
			type: 'array',
			items: {
				type: 'string',
			},
		},
		mode: {
			description: '\'day\' picks one day; \'stretch\' picks the first and then the last day, and a click after that starts again.',
			enum: ['day', 'stretch'],
		},
		marked: {
			description: 'Days with a mark under their number, such as the days of the con.',
			type: 'array',
			items: {
				type: 'string',
			},
		},
		min: {
			description: 'The first day that can be picked, as the database writes a date; the days before it are closed.',
			type: 'string',
		},
		max: {
			description: 'The last day that can be picked; the days after it are closed.',
			type: 'string',
		},
		ariaLabel: {
			description: 'The name a screen reader reads for the month ("Welke dagen?").',
			type: 'string',
		},
		onValueChange: {
			description: 'Called with the days picked after a click.',
			kind: 'function',
		},
	},
};
