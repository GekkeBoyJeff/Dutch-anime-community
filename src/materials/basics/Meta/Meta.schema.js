import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';

export const metaSchema = {
	title: 'Meta',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The facts, in reading order: usually the time, the place and the price.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['text'],
				properties: {
					icon: {
						...iconSchema.properties.name,
						description: 'The icon before the text.',
					},
					text: {
						description: 'The fact itself.',
						type: 'string',
					},
					url: {
						description: 'Where the fact leads: its text is then a link, with an arrow up and to the right after it.',
						type: 'string',
					},
					tone: {
						...tagSchema.properties.tone,
						description: 'Draws the fact as a tag of this colour (see Tag), with its icon inside the tag but never as a link (a url is not drawn), such as "Stand" in butter for what DAC does at a con; tags side by side stand closer together. Defaults to none: an icon and plain text.',
					},
				},
			},
		},
	},
};
