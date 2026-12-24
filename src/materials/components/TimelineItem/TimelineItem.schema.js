import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { iconMarkSchema } from '@/materials/basics/IconMark/IconMark.schema';
import { linkSchema } from '@/materials/basics/Link/Link.schema';
import { menuSchema } from '@/materials/components/Menu/Menu.schema';

export const timelineItemSchema = {
	title: 'TimelineItem',
	type: 'object',
	additionalProperties: false,
	required: ['title', 'icon'],
	properties: {
		title: {
			description: 'What happened or happens: \'Ingediend\', \'Gele warn · spoilers zonder spoilertag\'.',
			type: 'string',
		},
		sub: {
			description: 'When, by whom or what it means, under the title: \'Vandaag 17:42\', \'Name · 10 november 2026\'.',
			type: 'string',
		},
		link: {
			...linkSchema,
			description: 'A link after that line, such as to the message in Discord it is about.',
		},
		text: {
			description: 'More about it in a sentence, such as how long it counts.',
			type: 'string',
		},
		quote: {
			description: 'The words that came with it, in a box: a note, the reason of a ban.',
			type: 'string',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'The icon in its circle: a tick, a clock, a flag.',
		},
		tone: {
			...iconMarkSchema.properties.tone,
			description: 'The colour of the circle (see ICON_MARK_TONES). Defaults to \'muted\', for what is still to come.',
		},
		isQuiet: {
			description: 'Shows it quieter, for what no longer counts. Defaults to false.',
			type: 'boolean',
		},
		actions: {
			description: 'Buttons under it ("Intrekken").',
			type: 'array',
			items: buttonSchema,
		},
		menuItems: {
			description: 'The ⋯ menu at its end.',
			type: 'array',
			items: menuSchema.properties.items.items,
		},
		children: {
			description: 'What it opens under itself, such as every change of a version.',
			kind: 'node',
		},
	},
};
