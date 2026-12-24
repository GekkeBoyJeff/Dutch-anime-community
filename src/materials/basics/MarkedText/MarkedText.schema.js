export const markedTextSchema = {
	title: 'MarkedText',
	type: 'object',
	additionalProperties: false,
	required: ['text', 'query'],
	properties: {
		text: {
			description: 'The text.',
			type: 'string',
		},
		query: {
			description: 'What was typed; empty marks nothing.',
			type: 'string',
		},
	},
};
