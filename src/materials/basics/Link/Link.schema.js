import { interactiveSchema } from '@/materials/basics/Interactive/Interactive.schema';

// A Link takes what Interactive takes (InteractiveProps), but no content of its own and no ref.
const { children, ref, ...clickableProperties } = interactiveSchema.properties;

export const linkSchema = {
	title: 'Link',
	type: 'object',
	additionalProperties: false,
	required: ['value'],
	properties: {
		...clickableProperties,
		iconPosition: {
			description: 'Where the icon goes: start (before the text) or end. Defaults to end.',
			enum: ['start', 'end'],
		},
	},
};
