import { letterMarkSchema } from '@/materials/basics/LetterMark/LetterMark.schema';

export const stampSchema = {
	title: 'Stamp',
	type: 'object',
	additionalProperties: false,
	properties: {
		value: {
			description: 'The short name in the circle: \'DCC\'. Leave it out for an empty circle, a place where a stamp can come. Defaults to none.',
			type: 'string',
		},
		text: {
			description: 'A short line in the circle under the name: \'Winter ’25\', \'2026\', \'21 nov\', or \'’25\' on a small stamp. Defaults to none.',
			type: 'string',
		},
		label: {
			description: 'A word in the circle above the name: \'Volgende\'.',
			type: 'string',
		},
		title: {
			description: 'What the stamp stands for, under the circle: \'DCC winter\'.',
			type: 'string',
		},
		sub: {
			description: 'One line under the title, usually when: \'14 dec 2025\'.',
			type: 'string',
		},
		tone: {
			...letterMarkSchema.properties.tone,
			description: 'The colour of a stamp that was collected, one of the colours of a letter mark, so a con\'s mark and its badges match: its rings and name in the tint\'s dark shade, its inside in the light one. A stamp still to come and the empty circle have none.',
		},
		isUpcoming: {
			description: 'Draws the circle dashed and empty, for a stamp that is still to come. Defaults to false.',
			type: 'boolean',
		},
		size: {
			description: 'How large the stamp is (see StampSize). Defaults to \'l\'.\n\nThe stamp\'s size: \'s\' in a row of small stamps (46 px), \'m\' in a card (78 px), \'l\' on a page of its own (72 px on a phone, 112 px from the tablet up).',
			enum: ['s', 'm', 'l'],
		},
	},
};
