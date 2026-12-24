export const contentSchema = {
	title: 'Content',
	type: 'object',
	additionalProperties: false,
	properties: {
		value: {
			description: 'The text. May contain simple HTML such as `<strong>`, `<a>` or a list.',
			type: 'string',
		},
		element: {
			description: 'The HTML element to render. Defaults to \'div\'.',
			anyOf: [
				{
					type: 'string',
				},
				{
					kind: 'component',
				},
			],
		},
		size: {
			description: 'The type: \'large\' for an intro (body-l), \'standard\' for running text (body) and \'small\' for meta (small). Leave it out to keep the type around it, for a label inside a button, tab or menu.',
			enum: ['small', 'standard', 'large'],
		},
		id: {
			description: 'An id, so another element can point at this text (for example with aria-describedby).',
			type: 'string',
		},
		role: {
			description: 'An ARIA role, e.g. \'alert\' or \'status\' to have screen readers read the text out when it changes.',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
