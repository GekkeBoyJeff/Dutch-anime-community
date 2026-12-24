import { buttonSchema } from '@/materials/basics/Button/Button.schema';

export const fieldWithButtonSchema = {
	title: 'FieldWithButton',
	type: 'object',
	additionalProperties: false,
	required: ['children', 'action'],
	properties: {
		children: {
			description: 'The field: a TextInput of the small size, with a button of one short word inside it.',
			kind: 'node',
		},
		action: {
			...buttonSchema,
			description: 'The button inside the field: its word, whether it is off while nothing is typed, its spinner while it saves, and what it does. Drawn as a compact outline button.',
		},
	},
};
