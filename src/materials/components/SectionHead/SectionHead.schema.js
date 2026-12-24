import { actionsSchema } from '@/materials/basics/Actions/Actions.schema';
import { titleSchema } from '@/materials/basics/Title/Title.schema';

export const sectionHeadSchema = {
	title: 'SectionHead',
	type: 'object',
	additionalProperties: false,
	required: ['title'],
	properties: {
		label: {
			description: 'A word above the title, the word from the menu that leads to this part: \'Agenda\'.',
			type: 'string',
		},
		title: {
			description: 'One sentence with a full stop: \'Dit gaat er gebeuren.\'. May contain HTML, such as a `<br>`.',
			type: 'string',
		},
		intro: {
			description: 'One or two sentences under the title. May contain simple HTML.',
			type: 'string',
		},
		link: {
			description: 'A text link with an arrow under the intro.\n\nA text link with an arrow to more of the subject ("Al het nieuws").',
			type: 'object',
			additionalProperties: false,
			required: ['value', 'url'],
			properties: {
				value: {
					description: 'The link text.',
					type: 'string',
				},
				url: {
					description: 'Where the link goes.',
					type: 'string',
				},
			},
		},
		action: {
			...actionsSchema.properties.actions.items,
			description: 'One button under the intro, only in the head of a page that leads somewhere at once (\'Naar de Discord-server\' on "Word lid"). Buttons without a variant are \'primary\'.',
		},
		level: {
			description: 'The heading level of the title: 2 for a section on a page, 1 for the head of the page itself. Defaults to 2.',
			enum: [1, 2],
		},
		size: {
			...titleSchema.properties.size,
			description: 'How big the title looks (see Title): 2 for a block of photos, 3 inside the text of a post. Defaults to 1.',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
