export const ratingSchema = {
	title: 'Rating',
	type: 'object',
	additionalProperties: false,
	required: ['value'],
	properties: {
		value: {
			description: 'The score, from 0 to max. Anything between two whole stars shows as a half star, so 4.1 and 4.7 both show four and a half.',
			type: 'number',
		},
		max: {
			description: 'How many stars there are. Defaults to 5.',
			type: 'number',
		},
		ariaLabel: {
			description: 'The score in words for screen readers, e.g. \'4 out of 5 stars\'. Defaults to \'{value}/{max}\'.',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
