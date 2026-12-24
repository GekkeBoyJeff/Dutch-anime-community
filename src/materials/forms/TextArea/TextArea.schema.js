import { textInputSchema } from '@/materials/forms/TextInput/TextInput.schema';

export const textAreaSchema = {
	title: 'TextArea',
	type: 'object',
	additionalProperties: false,
	takesHtmlAttributes: 'TextareaHTMLAttributes',
	properties: {
		ref: {
			description: 'The `<textarea>` element, as a ref.',
			kind: 'ref',
		},
		rows: {
			description: 'How many lines high it is. Defaults to 4.',
			type: 'number',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
		size: {
			...textInputSchema.properties.size,
			description: 'default (52 high), small (46 high, the dashboard\'s forms) or compact (36 high, a narrow panel full of fields), the same as TextInput. Defaults to default.',
		},
		onValueChange: textInputSchema.properties.onValueChange,
	},
};
