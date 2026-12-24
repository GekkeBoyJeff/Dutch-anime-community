import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { iconMarkSchema } from '@/materials/basics/IconMark/IconMark.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';
import { menuSchema } from '@/materials/components/Menu/Menu.schema';

export const listItemSchema = {
	title: 'ListItem',
	type: 'object',
	additionalProperties: false,
	required: ['title'],
	properties: {
		title: {
			description: 'What the row is about: \'Gamenight\', \'Name Surname\'.',
			type: 'string',
		},
		count: {
			description: 'How many the thing holds, light beside the title: 14 documents. What waits to be done is a tag at the end instead. Defaults to 0: no number.',
			type: 'number',
		},
		sub: {
			description: 'One line under the title: \'Elke woensdag · 20:30 · Discord\'.',
			type: 'string',
		},
		avatar: {
			...avatarSchema,
			description: 'A face at the start (see Avatar), for a row about a person.',
		},
		mark: {
			...iconMarkSchema,
			description: 'An icon on a coloured square at the start (see IconMark), for a row about a thing.',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon on its own at the start, for a row of settings or at the foot of a card.',
		},
		time: {
			description: 'A time at the start, for a row of a programme.\n\nWhen the thing of a row is, at its start.',
			type: 'object',
			additionalProperties: false,
			required: ['from'],
			properties: {
				from: {
					description: 'When it starts: \'13:00\'.',
					type: 'string',
				},
				until: {
					description: 'When it ends, under the start.',
					type: 'string',
				},
			},
		},
		tag: {
			...tagSchema,
			description: 'A tag at the end that says where the thing stands ("Te betalen", "Live"), or how many wait in it (tone \'count\').',
		},
		value: {
			description: 'A short text at the end, such as how many have it or when it came: \'24 mensen\'.',
			type: 'string',
		},
		actions: {
			description: 'Buttons at the end ("Tellen", or an icon to mail and one to call).',
			type: 'array',
			items: buttonSchema,
		},
		menuItems: {
			description: 'The ⋯ menu at the end.',
			type: 'array',
			items: menuSchema.properties.items.items,
		},
		trailingIcon: {
			...iconSchema.properties.name,
			description: 'An icon at the very end, such as \'chevron-right\' for a row that leads on.',
		},
		url: {
			description: 'Where the row leads: its title is the link, and the whole row opens it.',
			type: 'string',
		},
		onClick: {
			description: 'What pressing the row does, when it leads to no page or does something besides.',
			kind: 'function',
		},
		isDanger: {
			description: 'Shows the row in red, for one that removes something for good (\'Account verwijderen\'). Defaults to false.',
			type: 'boolean',
		},
		isMuted: {
			description: 'Shows the row in grey, for one that only stands there, such as when the doors open. Defaults to false.',
			type: 'boolean',
		},
		isNew: {
			description: 'Whether this is the row just added, such as the visitor counted last: it stands out in green. Defaults to false.',
			type: 'boolean',
		},
	},
};
