import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { iconMarkSchema } from '@/materials/basics/IconMark/IconMark.schema';

export const chipSchema = {
	title: 'Chip',
	description: 'Besides its own props it takes what Base UI hands to a chip in a field (a ref and the keys that walk along the chips).',
	type: 'object',
	additionalProperties: false,
	takesHtmlAttributes: 'HTMLAttributes',
	required: ['value'],
	properties: {
		ref: {
			description: 'The chip\'s element, as a ref: Base UI hands one to a chip in a field.',
			kind: 'ref',
		},
		value: {
			description: 'Who or what it is: \'Name\', \'Alleen nieuw\'.',
			type: 'string',
		},
		sub: {
			description: 'More about it after the name, such as an address; a phone leaves it out.',
			type: 'string',
		},
		avatar: {
			...avatarSchema,
			description: 'A face at the start (see Avatar).',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon at the start.',
		},
		mark: {
			...iconMarkSchema,
			description: 'A number or an icon on a coloured square at the start (see IconMark).',
		},
		tone: {
			description: 'How a chip looks: \'default\', white with a line, for a person or an address; \'dark\', for a choice that narrows what shows (a filter), where a press anywhere on it takes it off.',
			enum: ['default', 'dark'],
		},
		isOff: {
			description: 'Whether it is switched off: crossed out, such as someone who is not thanked after all.',
			type: 'boolean',
		},
		onRemove: {
			description: 'Called by the cross at the end, to take it out. Defaults to none: no cross.',
			kind: 'function',
		},
	},
};
