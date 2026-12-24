export const jsonLdSchema = {
	title: 'JsonLd',
	type: 'object',
	additionalProperties: false,
	required: ['data'],
	properties: {
		data: {
			description: 'The object to write, as buildGraph makes it.\n\nOne schema.org object, as JSON-LD writes it.',
			type: 'object',
			additionalProperties: true,
		},
	},
};
