import { footerSchema } from '@/materials/structures/Footer/Footer.schema';
import { navigationSchema } from '@/materials/structures/Navigation/Navigation.schema';

export const siteFrameSchema = {
	title: 'SiteFrame',
	type: 'object',
	additionalProperties: false,
	required: ['children'],
	properties: {
		navigation: {
			...navigationSchema,
			description: 'The menu bar, as loadPageFrame() gives it. Defaults to none: the page stands without it (one block on its own in "Blok toevoegen").',
		},
		footer: {
			...footerSchema,
			description: 'What the footer says. Defaults to none, like the menu bar.',
		},
		children: {
			description: 'The page in the white panel: its blocks, each a section.',
			kind: 'node',
		},
	},
};
