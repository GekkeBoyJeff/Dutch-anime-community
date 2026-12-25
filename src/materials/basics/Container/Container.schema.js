export const containerSchema = {
	title: 'Container',
	type: 'object',
	additionalProperties: false,
	properties: {
		children: {
			description: 'The content to centre.',
			kind: 'node',
		},
	},
};
