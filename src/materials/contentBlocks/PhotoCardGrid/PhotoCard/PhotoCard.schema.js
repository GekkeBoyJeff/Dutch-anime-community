import { mediaSchema } from '@/materials/basics/Media/Media.schema';
import { photoPlaceholderSchema } from '@/materials/components/PhotoPlaceholder/PhotoPlaceholder.schema';

export const photoCardSchema = {
	title: 'PhotoCard',
	type: 'object',
	additionalProperties: false,
	required: ['title'],
	properties: {
		title: {
			description: 'What the photo is of, e.g. "De DAC Meet" or "Spelletjesmiddag".',
			type: 'string',
		},
		line: {
			description: 'The small line above the title: where or when, e.g. "Za 25 oktober · Den Haag", or the scene, e.g. "Elke week op Discord.".',
			type: 'string',
		},
		media: {
			...mediaSchema,
			description: 'The photo that fills the card. Without one the placeholder fills it and the words are dark.',
		},
		placeholder: {
			...photoPlaceholderSchema.properties.name,
			description: 'What fills the card when there is no photo (see PhotoPlaceholder): a TV for something online, or Amelia. Defaults to the grey frame.',
		},
		url: {
			description: 'Where the card leads. The whole card becomes the link.',
			type: 'string',
		},
		isTextOnTop: {
			description: 'Puts the words at the top in body size, the title with an arrow, as for what DAC does on "Home". Defaults to false: a small line and a title at the bottom.',
			type: 'boolean',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
