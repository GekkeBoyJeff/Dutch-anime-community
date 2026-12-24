import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const textInputSchema = {
	title: 'TextInput',
	type: 'object',
	additionalProperties: false,
	takesHtmlAttributes: 'InputHTMLAttributes',
	properties: {
		ref: {
			description: 'The `<input>` element, as a ref.',
			kind: 'ref',
		},
		className: {
			description: 'Extra class names on the box around the `<input>`, for the consumer\'s own styling.',
			type: 'string',
		},
		type: {
			description: 'The kind of field, as on an `<input>`. Defaults to \'text\'. A date or time field opens the browser\'s calendar or clock when it is clicked.',
			type: 'string',
		},
		onClick: {
			description: 'Called on a click in the field, before a date or time field opens its picker.',
			kind: 'function',
		},
		size: {
			description: 'How tall the field is (see TextInputSize). Defaults to default.\n\nHow tall a field is: default 52 (the site and the dashboard), small 46 (a smaller form, such as the sign-in), compact 36 with small type, square corners and no shadow (a narrow panel full of fields, such as the page editor\'s).',
			enum: ['default', 'small', 'compact'],
		},
		variant: {
			description: 'How the field looks (see TextInputVariant). Defaults to field.\n\nHow a field looks: \'field\' (a box with a line) or \'plain\' (text typed in place, a line only on hover and focus).',
			enum: ['field', 'plain'],
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon in front of the text, such as `discord` for a name that comes from Discord or `search`.',
		},
		prefix: {
			description: 'A short text in front of the value, such as "€" for an amount.',
			type: 'string',
		},
		onValueChange: {
			description: 'Called on every change with the new text (\'\' when cleared).',
			kind: 'function',
		},
	},
};
