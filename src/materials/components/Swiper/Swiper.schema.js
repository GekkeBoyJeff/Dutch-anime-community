import { sectionHeadSchema } from '@/materials/components/SectionHead/SectionHead.schema';

export const swiperSchema = {
	title: 'Swiper',
	type: 'object',
	additionalProperties: false,
	required: ['children'],
	properties: {
		children: {
			description: 'The slides: each child is one slide.',
			kind: 'node',
		},
		title: {
			description: 'The title in the head, an h2 in the look of the heading of a part of a page, as an inset card\'s head has it: "Op de planning". Defaults to none: no head, and the buttons stand under the row.',
			type: 'string',
		},
		link: {
			...sectionHeadSchema.properties.link,
			description: 'A text link with an arrow in the head, beside the title, to the rest of what the row shows ("Alles"). Defaults to none.',
		},
		ariaLabel: {
			description: 'What a screen reader calls the whole row. Defaults to the title; without a title give one, such as the title of the section around it.',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
