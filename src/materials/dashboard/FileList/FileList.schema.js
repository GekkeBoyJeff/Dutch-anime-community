import { tagSchema } from '@/materials/basics/Tag/Tag.schema';
import { menuSchema } from '@/materials/components/Menu/Menu.schema';

export const fileListSchema = {
	title: 'FileList',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The files, in the order they show.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['key', 'name', 'onOpen'],
				properties: {
					key: {
						description: 'A key that stays the same for this row.',
						type: 'string',
					},
					name: {
						description: 'The file\'s name ("Plattegrond hal 7.pdf").',
						type: 'string',
					},
					sub: {
						description: 'A line under the name ("880 kB · Name · 4 dec").',
						type: 'string',
					},
					tag: {
						...tagSchema,
						description: 'A tag at the end of the row ("Staff ziet dit").',
					},
					onOpen: {
						description: 'Opens the file.',
						kind: 'function',
					},
					onDownload: {
						description: 'Saves the file, from a round button with an arrow down at the end of the row. Defaults to none: no button.',
						kind: 'function',
					},
					actions: {
						description: 'The ⋯ menu at the end of the row.',
						type: 'array',
						items: menuSchema.properties.items.items,
					},
				},
			},
		},
	},
};
