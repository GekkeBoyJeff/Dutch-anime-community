export const stackSchema = {
	title: 'Stack',
	type: 'object',
	additionalProperties: false,
	properties: {
		children: {
			description: 'The components to stack, in order from top to bottom.',
			kind: 'node',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
