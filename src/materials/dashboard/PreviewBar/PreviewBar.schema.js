import { buttonSchema } from '@/materials/basics/Button/Button.schema';

export const previewBarSchema = {
	title: 'PreviewBar',
	type: 'object',
	additionalProperties: false,
	required: ['text', 'actions'],
	properties: {
		text: {
			description: 'What the reader looks at: \'Voorbeeld · nog niet live\'.',
			type: 'string',
		},
		actions: {
			description: 'The ways back and on.',
			type: 'array',
			items: buttonSchema,
		},
	},
};
