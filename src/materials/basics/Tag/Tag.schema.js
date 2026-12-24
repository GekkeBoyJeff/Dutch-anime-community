import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const tagSchema = {
	title: 'Tag',
	type: 'object',
	additionalProperties: false,
	required: ['value'],
	properties: {
		value: {
			description: 'The visible text: a word or two, never a sentence.',
			type: 'string',
		},
		tone: {
			description: 'How the tag looks (see TagTone). Defaults to default.\n\nHow a tag looks: default: a fact such as a price, a tier or a date, or a kind ("Meetup") or rank ("Lid"), on the surface\'s tag colour. purple: a kind or rank that stands out, such as "Con" or "Stand-staff". butter: a kind that stands out beside a purple one, such as "Stand" beside "Events", or the topic "Partners". glass, dark: a tag on top of a photo, light or dark. good, yellow, red, open, expired: a status, with a dot, or with its icon in the dot\'s place: all in order (or live), a yellow warning (or something to check), a red warning or a ban, something to do or to wait for (purple, as in Alert), and something that is over or not open (also a draft). good-text: the green of good as words only, without a surface or a dot, at the end of a row or a heading: "Staff ziet dit" on what the staff reads. count: a small number, such as how many things wait behind a tab. ink: in the colour of the text, with the surface\'s colour on it: "Bot" beside a name in a chat.',
			enum: [
				'default',
				'purple',
				'butter',
				'glass',
				'dark',
				'good',
				'good-text',
				'yellow',
				'red',
				'open',
				'expired',
				'count',
				'ink',
			],
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon before the text, such as an eye before "Alleen lezen".',
		},
		size: {
			description: 'How large the tag is (see TagSize). Defaults to default.\n\nHow large a tag is: default (30 high), or small (as high as its caption text, in capitals) beside a name.',
			enum: ['default', 'small'],
		},
		isPill: {
			description: 'Draws the tag as a lower, fully rounded pill: the status and kind pills in the dashboard\'s rows and the kind above a post. Defaults to false.',
			type: 'boolean',
		},
		look: {
			description: 'How the tag is filled (see TagLook). Defaults to \'tinted\'.\n\nHow a tag is filled: \'tinted\' in its tone\'s colours, or \'control\' like the buttons beside it (white, with a hairline, dark text, fully round and as high as a tap), its tone only in its dot, for a status among buttons such as in the bar of a full-screen tool ("● Publieksscherm verbonden").',
			enum: ['tinted', 'control'],
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
