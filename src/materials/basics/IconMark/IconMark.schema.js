import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { ICON_MARK_TONES } from '@/materials/basics/IconMark/IconMark';

export const iconMarkSchema = {
	title: 'IconMark',
	type: 'object',
	additionalProperties: false,
	properties: {
		icon: {
			...iconSchema.properties.name,
			description: 'The icon on the tint. Defaults to none: then the mark shows value.',
		},
		value: {
			description: 'A number instead of an icon: which hint or question this is.',
			type: 'number',
		},
		size: {
			description: 'How large the mark is, in pixels (see IconMarkSize). Defaults to 40.\n\nHow large the mark is, in pixels: 24 beside one line of text, 32 beside a fact or a small row, 40 beside a title with a line under it, 48 beside a heading, 64 above a large text in an empty space.',
			enum: [24, 32, 40, 48, 64],
		},
		tone: {
			description: 'The tint and the icon\'s colour (see ICON_MARK_TONES). Defaults to \'default\'.',
			enum: ICON_MARK_TONES,
		},
		shape: {
			description: 'The outline (see IconMarkShape). Defaults to \'circle\'.\n\nThe outline of the tint: a circle, or a square with rounded corners.',
			enum: ['circle', 'square'],
		},
	},
};
