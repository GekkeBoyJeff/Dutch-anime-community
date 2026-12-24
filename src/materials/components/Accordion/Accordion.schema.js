export const accordionSchema = {
	title: 'Accordion',
	type: 'object',
	additionalProperties: false,
	required: ['items', 'open', 'onOpenChange'],
	properties: {
		items: {
			description: 'The rows, top to bottom.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['id', 'title', 'text'],
				properties: {
					id: {
						description: 'A unique id for this row; `open` lists the ids of the open rows.',
						type: 'string',
					},
					title: {
						description: 'The question on the row you click to open it. May contain HTML.',
						type: 'string',
					},
					text: {
						description: 'The answer that shows when the row is open. May contain HTML.',
						type: 'string',
					},
				},
			},
		},
		open: {
			description: 'The ids of the open rows; an empty list when every row is closed.',
			type: 'array',
			items: {
				type: 'string',
			},
		},
		onOpenChange: {
			description: 'Called with the ids of the open rows every time a row opens or closes.',
			kind: 'function',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
