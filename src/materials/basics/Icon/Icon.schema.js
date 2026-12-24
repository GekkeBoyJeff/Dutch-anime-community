import { ICON_NAMES } from '@/materials/basics/Icon/Icon';

export const iconSchema = {
	title: 'Icon',
	type: 'object',
	additionalProperties: false,
	required: ['name'],
	properties: {
		name: {
			description: 'Which icon to draw.\n\nThe name of one icon in ICONS, such as \'search\' or \'chevron-down\'.',
			enum: ICON_NAMES,
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
