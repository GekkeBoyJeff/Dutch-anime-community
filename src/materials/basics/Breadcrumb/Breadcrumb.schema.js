import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const breadcrumbSchema = {
	title: 'Breadcrumb',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The steps, from the top down: "Evenementen", "Dutch Comic Con winter".',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value'],
				properties: {
					value: {
						description: 'The visible text.',
						type: 'string',
					},
					url: {
						description: 'Where the step links to. Leave it out on the last step when that is the page you are on.',
						type: 'string',
					},
				},
			},
		},
		icon: {
			...iconSchema.properties.name,
			description: 'The icon between two steps, such as chevron-right. Defaults to none: the character ›.',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
