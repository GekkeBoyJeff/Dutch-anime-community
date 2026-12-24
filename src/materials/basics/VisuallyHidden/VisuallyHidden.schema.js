export const visuallyHiddenSchema = {
	title: 'VisuallyHidden',
	type: 'object',
	additionalProperties: false,
	required: ['value'],
	properties: {
		value: {
			description: 'The text only screen readers hear.',
			type: 'string',
		},
		id: {
			description: 'An id, so another element can point at this text (a dialog uses it as its name).',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
