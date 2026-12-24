export const dividerSchema = {
	title: 'Divider',
	type: 'object',
	additionalProperties: false,
	properties: {
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
