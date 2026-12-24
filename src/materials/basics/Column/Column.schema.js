const responsiveSpanSchema = {
	anyOf: [
		{
			enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
		},
		{
			type: 'object',
			additionalProperties: false,
			properties: {
				default: {
					enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
				},
				tablet: {
					enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
				},
				desktop: {
					enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
				},
			},
		},
	],
};

export const columnSchema = {
	title: 'Column',
	type: 'object',
	additionalProperties: false,
	properties: {
		span: {
			...responsiveSpanSchema,
			description: 'How many of the 12 columns the cell takes. Leave it out for the full width.\n\nOne number for every screen width, or one per screen such as `{ default: 12, tablet: 6, desktop: 4 }`.',
		},
		offset: {
			...responsiveSpanSchema,
			description: 'How many empty columns come before the cell.\n\nOne number for every screen width, or one per screen such as `{ default: 12, tablet: 6, desktop: 4 }`.',
		},
		children: {
			description: 'The content of the cell.',
			kind: 'node',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
