export const queryContentSchema = {
	title: 'QueryContent',
	type: 'object',
	additionalProperties: false,
	required: ['query', 'failedText', 'children'],
	properties: {
		query: {
			description: 'The part\'s query, as useQuery gives it.\n\nThe part of a query\'s result it reads: TanStack Query\'s useQuery gives it as it is.',
			type: 'object',
			additionalProperties: false,
			required: ['status', 'data', 'refetch'],
			properties: {
				status: {
					description: '\'pending\' while it loads the first time, \'error\' when that failed, \'success\' once it has loaded.',
					enum: ['pending', 'error', 'success'],
				},
				data: {
					description: 'The data, undefined until it has loaded.',
					kind: 'any',
				},
				refetch: {
					description: 'Loads it again, for the retry.',
					kind: 'function',
				},
			},
		},
		failedText: {
			description: 'What the error says when the first load failed ("Je badges zijn niet geladen.").',
			type: 'string',
		},
		children: {
			description: 'What the part draws from its data.',
			kind: 'function',
		},
	},
};
