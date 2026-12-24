export const countBarSchema = {
	title: 'CountBar',
	type: 'object',
	additionalProperties: false,
	required: ['label', 'value', 'max', 'ariaLabel'],
	properties: {
		label: {
			description: 'What is counted, beside the count: "Plekken bezet".',
			type: 'string',
		},
		value: {
			description: 'How many there are: the 9 of "9 / 12".',
			type: 'number',
		},
		max: {
			description: 'How many there can be: the 12 of "9 / 12".',
			type: 'number',
		},
		ariaLabel: {
			description: 'The count in words, for screen readers: "9 van 12 plekken bezet".',
			type: 'string',
		},
	},
};
