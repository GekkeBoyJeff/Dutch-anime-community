export const fieldRowSchema = {
	title: 'FieldRow',
	type: 'object',
	additionalProperties: false,
	required: ['children'],
	properties: {
		children: {
			description: 'The Fields that stand side by side.',
			kind: 'node',
		},
	},
};
