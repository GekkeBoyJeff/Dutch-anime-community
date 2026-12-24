export const autocompleteSchema = {
	title: 'Autocomplete',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'onValueChange', 'items'],
	properties: {
		value: {
			description: 'The text in the field.',
			type: 'string',
		},
		onValueChange: {
			description: 'Called with the text as it is typed, and with a suggestion\'s text when one is chosen.',
			kind: 'function',
		},
		items: {
			description: 'The suggestions for what is typed now, the best first.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value'],
				properties: {
					value: {
						description: 'What choosing it fills in ("Frieren: Beyond Journey\'s End").',
						type: 'string',
					},
					description: {
						description: 'The line under it that tells it from the others ("Sousou no Frieren · serie · 2023").',
						type: 'string',
					},
				},
			},
		},
		placeholder: {
			description: 'The grey text in the empty field.',
			type: 'string',
		},
		maxLength: {
			description: 'The most characters the field takes. Defaults to no limit.',
			type: 'number',
		},
		onFocus: {
			description: 'Called when the field gets the cursor, to load what the search needs only once someone uses it.',
			kind: 'function',
		},
	},
};
