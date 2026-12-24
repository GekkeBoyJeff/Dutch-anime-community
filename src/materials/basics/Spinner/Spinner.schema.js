export const spinnerSchema = {
	title: 'Spinner',
	type: 'object',
	additionalProperties: false,
	required: ['ariaLabel'],
	properties: {
		ariaLabel: {
			description: 'What screen readers say while it spins.',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
