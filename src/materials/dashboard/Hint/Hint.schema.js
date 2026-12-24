import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const hintSchema = {
	title: 'Hint',
	type: 'object',
	additionalProperties: false,
	required: ['text'],
	properties: {
		text: {
			description: 'The line itself ("Naam, Discord-naam en rang komen uit Discord.").',
			type: 'string',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon before it that says where it comes from, such as Discord or a lock.',
		},
	},
};
