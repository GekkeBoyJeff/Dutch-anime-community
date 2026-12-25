import { interactiveSchema } from '@/materials/basics/Interactive/Interactive.schema';

const { children, ref, ...clickableProperties } = interactiveSchema.properties;

export const pillSchema = {
	title: 'Pill',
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
			description: 'An icon before the text.',
		},
		count: {
			description: 'How many results this filter matches, written after the text ("Nieuws · 8").',
			type: 'number',
		},
		isCountApart: {
			description: 'Writes the count apart, smaller and in grey ("Alle 6"), and a pill whose count is 0 all in grey, as the rows of filters above the dashboard\'s lists do. Defaults to false: the count follows a dot ("Nieuws · 8").',
			type: 'boolean',
		},
		isActive: {
			description: 'Marks the pill as the chosen filter: it fills in with the surface\'s selected colour.',
			type: 'boolean',
		},
	},
};
