import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const actionsSchema = {
	title: 'Actions',
	type: 'object',
	additionalProperties: false,
	properties: {
		actions: {
			description: 'The buttons, in order.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value'],
				properties: {
					value: {
						description: 'The button text.',
						type: 'string',
					},
					url: {
						description: 'Where the button links to. Without one the button stands there disabled: where it goes is not known yet.',
						type: 'string',
					},
					variant: {
						...buttonSchema.properties.variant,
						description: 'How the button looks. Defaults to the row\'s defaultVariant.',
					},
					target: {
						description: 'The link target, e.g. "_blank" to open a new tab.',
						type: 'string',
					},
					icon: {
						...iconSchema.properties.name,
						description: 'An icon after the text.',
					},
				},
			},
		},
		defaultVariant: {
			description: 'The look of every button that does not set its own variant. Defaults to primary.',
			enum: ['primary', 'secondary', 'outline'],
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
