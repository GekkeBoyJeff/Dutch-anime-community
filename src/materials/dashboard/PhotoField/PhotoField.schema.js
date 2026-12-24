import { mediaSchema } from '@/materials/basics/Media/Media.schema';

export const photoFieldSchema = {
	title: 'PhotoField',
	type: 'object',
	additionalProperties: false,
	required: ['name', 'onReplace', 'onRemove'],
	properties: {
		media: {
			...mediaSchema,
			description: 'The photo. Defaults to none: the frame is empty.',
		},
		name: {
			description: 'Its file name, or what stands there without one ("Nog geen foto").',
			type: 'string',
		},
		text: {
			description: 'A line under the name, such as where it shows.',
			type: 'string',
		},
		disabled: {
			description: 'Hides the buttons, for someone who may only read. Defaults to false.',
			type: 'boolean',
		},
		onReplace: {
			description: 'Called by "Vervangen", and by "Kiezen" while there is no photo.',
			kind: 'function',
		},
		onRemove: {
			description: 'Called by "Weghalen".',
			kind: 'function',
		},
	},
};
