export const quoteSchema = {
	title: 'Quote',
	type: 'object',
	additionalProperties: false,
	required: ['text'],
	properties: {
		text: {
			description: 'What someone wrote, without the quotation marks ("Mijn trein naar huis gaat om 15:30.").',
			type: 'string',
		},
	},
};
