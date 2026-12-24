export const printHeadSchema = {
	title: 'PrintHead',
	type: 'object',
	additionalProperties: false,
	required: ['text'],
	properties: {
		text: {
			description: 'What the page is, under the name: "Jaaroverzicht 2026".',
			type: 'string',
		},
	},
};
