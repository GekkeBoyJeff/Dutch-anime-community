import { mediaSchema } from '@/materials/basics/Media/Media.schema';

export const photoViewerSchema = {
	title: 'PhotoViewer',
	type: 'object',
	additionalProperties: false,
	required: ['open', 'onOpenChange', 'title', 'items', 'onValueChange'],
	properties: {
		open: {
			description: 'Whether the viewer is open. The parent keeps track of it.',
			type: 'boolean',
		},
		onOpenChange: {
			description: 'Called with the new state every time it opens or closes (Escape, a click beside the panel, the cross).',
			kind: 'function',
		},
		title: {
			description: 'What the photos are of, over the grid and under one photo on a phone: "Zo ziet de stand eruit.". May contain a little HTML, as a block\'s title does.',
			type: 'string',
		},
		items: {
			description: 'The photos, in order.',
			type: 'array',
			items: mediaSchema,
		},
		value: {
			description: 'The photo that shows large, counted from 0. Defaults to none: all of them in the grid.',
			type: 'number',
		},
		onValueChange: {
			description: 'Called with the photo to show large, or with none for "Alle foto’s".',
			kind: 'function',
		},
	},
};
