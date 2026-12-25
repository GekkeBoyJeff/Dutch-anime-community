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
		value: {
			...clickableProperties.value,
			description: 'The visible text.',
		},
		icon: {
			...clickableProperties.icon,
			description: 'An icon beside the text: an arrow after a link that leads on to more ("Hele agenda →"), or a calendar before "In je agenda".',
		},
		iconPosition: {
			description: 'Where the icon goes: start (before the text) or end. Defaults to end.',
			enum: ['start', 'end'],
		},
	},
};
