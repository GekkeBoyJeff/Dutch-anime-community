import { interactiveSchema } from '@/materials/basics/Interactive/Interactive.schema';

const { children, ref, ...clickableProperties } = interactiveSchema.properties;

export const linkSchema = {
	title: 'Link',
	description: 'The props of Interactive, but no content of its own (`children`) and no `ref`, plus the props below.',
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
			description: 'Where the icon goes: start (before the text) or end.',
			enum: ['start', 'end'],
		},
	},
};
