import { mediaSchema } from '@/materials/basics/Media/Media.schema';

export const slidingRowSchema = {
	title: 'SlidingRow',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The items that scroll past, in order. They move at the same pace however many there are.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['value'],
				properties: {
					value: {
						description: 'The text, or for a logo the name of whose logo it is. The text shows while there is no logo.',
						type: 'string',
					},
					media: {
						...mediaSchema,
						description: 'A logo shown instead of the text, as heavy as the logos beside it. Defaults to none: the text.',
					},
				},
			},
		},
		direction: {
			description: 'Which way the items move. Defaults to \'left\'.',
			enum: ['left', 'right'],
		},
		isPaused: {
			description: 'Whether the row stands still. Something that moves by itself for longer than five seconds needs a way to stop it, also without a mouse (WCAG 2.2.2), so the consumer shows a pause button and passes its state here. Defaults to false.',
			type: 'boolean',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
