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
			description: 'How large the mark is (see IconMarkSize). Defaults to \'m\'.\n\nHow large the mark is: \'xs\' 24 pixels, beside one line of text; \'s\' 32, beside a fact or a small row; \'m\' 40, beside a title with a line under it; \'l\' 48, beside a heading; \'xl\' 64, above a large text in an empty space.',
			enum: ['xs', 's', 'm', 'l', 'xl'],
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
