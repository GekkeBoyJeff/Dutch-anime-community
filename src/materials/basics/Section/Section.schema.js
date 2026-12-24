import { COLORSETS } from '@/materials/basics/Section/Section';

export const sectionSchema = {
	title: 'Section',
	type: 'object',
	additionalProperties: false,
	properties: {
		element: {
			description: 'The HTML element to render, e.g. \'header\' or \'footer\'. Defaults to \'section\'.',
			anyOf: [
				{
					type: 'string',
				},
				{
					kind: 'component',
				},
			],
		},
		colorset: {
			description: 'The colour theme for everything inside. Components read their colours from it, so none needs a colour prop. Leave it out to keep the colours around it.',
			enum: COLORSETS,
		},
		size: {
			description: 'How much space the section has above and below its content, chosen by what the block is, never by its colour: s for strips (numbers) and page headers, m for most blocks, l for the hero and the closing section. Defaults to m.',
			enum: ['s', 'm', 'l'],
		},
		id: {
			description: 'An id, so a link can jump to this section: \'/contact#logo-en-fotos\'.',
			type: 'string',
		},
		children: {
			description: 'The content of the block, usually a Container.',
			kind: 'node',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
