import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { linkSchema } from '@/materials/basics/Link/Link.schema';

export const menuFeaturedSchema = {
	title: 'MenuFeatured',
	type: 'object',
	additionalProperties: false,
	required: ['caption', 'title'],
	properties: {
		imageUrl: {
			description: 'A small picture at the top, e.g. Amelia. Decorative, so it has no alt text.',
			type: 'string',
		},
		faces: {
			description: 'A row of faces, each a member\'s photo or Amelia without one (see AvatarProps), e.g. the team.',
			type: 'array',
			items: avatarSchema,
		},
		caption: {
			description: 'The small line above the title, e.g. "Elke vrijdag · 20:00".',
			type: 'string',
		},
		title: {
			description: 'The title, e.g. "Watchparty in #cinema".',
			type: 'string',
		},
		text: {
			description: 'One sentence under the title.',
			type: 'string',
		},
		action: {
			...linkSchema,
			description: 'The link at the bottom, with an arrow after it, e.g. "Naar de agenda".',
		},
	},
};
