import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';

export const avatarStackSchema = {
	title: 'AvatarStack',
	type: 'object',
	additionalProperties: false,
	properties: {
		items: {
			description: 'The first few faces, each a member\'s photo or Amelia without one (see AvatarProps), in the order they signed up. Five is what fits beside the sentence.',
			type: 'array',
			items: avatarSchema,
		},
		moreCount: {
			description: 'How many more there are than the faces show, as "+20" after them.',
			type: 'number',
		},
		value: {
			description: 'The sentence beside the faces, written out in full: \'Name Surname, Name Surname en 22 anderen gaan\'. Defaults to none: what it sits in says it.',
			type: 'string',
		},
		size: {
			description: 'How large a face is, in pixels: 32, 24 beside small text, or 40 in the featured block of a menu. Defaults to 32.',
			enum: [24, 32, 40],
		},
	},
};
