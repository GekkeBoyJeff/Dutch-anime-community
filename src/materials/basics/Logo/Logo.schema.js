import { mediaSchema } from '@/materials/basics/Media/Media.schema';

export const logoSchema = {
	title: 'Logo',
	type: 'object',
	additionalProperties: false,
	required: ['media'],
	properties: {
		media: {
			...mediaSchema,
			description: 'The logo: its address, and for screen readers the organisation\'s name. Without an address nothing shows.',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
