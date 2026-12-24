import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const iconFactListSchema = {
	title: 'IconFactList',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The facts, in order.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['icon', 'value'],
				properties: {
					icon: {
						...iconSchema.properties.name,
						description: 'The icon before the line: \'calendar\', \'map-pin\', \'ticket\', \'users\'.',
					},
					lead: {
						description: 'Words before a link: \'Samen met\'.',
						type: 'string',
					},
					value: {
						description: 'The line: \'Zaterdag 17 januari\', \'Geplaatst op 12 november 2026\', or the link\'s text.',
						type: 'string',
					},
					url: {
						description: 'Where the line links, underlined; an address on another site opens in a new tab. Defaults to none: plain words.',
						type: 'string',
					},
					note: {
						description: 'The grey line under it: \'13:00 tot 18:00\', \'Bijgewerkt op 13 november om 10:15\'.',
						type: 'string',
					},
					placeholder: {
						description: 'A word in a grey box after the line, for what is filled in later: \'publicatiedatum\'.',
						type: 'string',
					},
				},
			},
		},
	},
};
