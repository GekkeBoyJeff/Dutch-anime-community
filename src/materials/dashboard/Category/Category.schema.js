export const categorySchema = {
	title: 'Category',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'color'],
	properties: {
		value: {
			description: 'The name of the category ("Materiaal").',
			type: 'string',
		},
		color: {
			description: 'The colour of its square (see CategoryColor).\n\nThe colour of a category\'s square. It only tells categories apart; it never means good or bad.',
			enum: ['purple', 'blue', 'yellow', 'teal', 'pink', 'green', 'grey', 'light-grey'],
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
	},
};
