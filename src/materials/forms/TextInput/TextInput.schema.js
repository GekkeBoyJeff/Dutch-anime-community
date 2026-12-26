import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const textInputSchema = {
	title: 'TextInput',
	description: 'Every attribute a native `<input>` takes (type, name, placeholder, value, disabled, readOnly, ref, …) plus the props below. The native `size` (a width in characters) and `prefix` attributes are left out because this component uses those names for its own props, and `onChange` because the text comes through onValueChange.',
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
			description: 'The kind of field, as on an `<input>`. A date or time field opens the browser\'s calendar or clock when it is clicked.',
			type: 'string',
		},
		onClick: {
			description: 'Called on a click in the field, before a date or time field opens its picker.',
			kind: 'function',
		},
		size: {
			description: 'How tall a field is: default 52 (the site and the dashboard), small 46 (a smaller form, such as the sign-in), compact 36 with small type, square corners and no shadow (a narrow panel full of fields, such as the page editor\'s); on a screen without a mouse the text of compact has the body size and the field is 39 high, because an iPhone zooms the page in on a field with smaller text.',
			enum: ['default', 'small', 'compact'],
		},
		variant: {
			description: 'How a field looks: \'field\' (a box with a line) or \'plain\' (text typed in place, a line only on hover and focus).',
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
