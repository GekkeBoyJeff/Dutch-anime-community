export const containerSchema = {
	title: 'Container',
	type: 'object',
	additionalProperties: false,
	properties: {
		children: {
			description: 'The content to centre.',
			kind: 'node',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
