export const inlineErrorSchema = {
	title: 'InlineError',
	type: 'object',
	additionalProperties: false,
	required: ['text'],
	properties: {
		text: {
			description: 'What did not load and what that means ("Ruilen en voorstellen zijn niet geladen. De aantallen kunnen te laag zijn.").',
			type: 'string',
		},
		onRetry: {
			description: 'Called by the retry. Without it there is no retry.',
			kind: 'function',
		},
	},
};
