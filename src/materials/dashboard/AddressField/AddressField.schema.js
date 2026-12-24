import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

const addressChoiceSchema = {
	type: 'object',
	additionalProperties: false,
	required: ['address'],
	properties: {
		address: {
			type: 'string',
		},
		name: {
			description: 'Whose it is ("Mark Peters"): on its chip before the address, and under it in the suggestions. Defaults to none: the address alone.',
			type: 'string',
		},
	},
};

export const addressFieldSchema = {
	title: 'AddressField',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'onValueChange', 'ariaLabel', 'sections'],
	properties: {
		value: {
			description: 'The addresses chosen.',
			type: 'array',
			items: addressChoiceSchema,
		},
		onValueChange: {
			description: 'Called with the addresses chosen after a choice or a chip taken off.',
			kind: 'function',
		},
		ariaLabel: {
			description: 'What the field is for, for a screen reader ("Aan").',
			type: 'string',
		},
		sections: {
			description: 'The addresses it suggests while typing: what matches the heading, an address or a name shows.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['heading', 'icon', 'items'],
				properties: {
					heading: {
						type: 'string',
					},
					icon: {
						...iconSchema.properties.name,
						description: 'The icon before the heading.',
					},
					items: {
						type: 'array',
						items: addressChoiceSchema,
					},
				},
			},
		},
		taken: {
			description: 'The addresses other fields of the mail hold, grey in the suggestions.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['address', 'text'],
				properties: {
					address: {
						type: 'string',
					},
					text: {
						description: 'Where it stands ("staat al bij Aan").',
						type: 'string',
					},
				},
			},
		},
		max: {
			description: 'How many addresses it holds at most; once full, it has no place to type. Defaults to no limit.',
			type: 'number',
		},
		placeholder: {
			description: 'The grey text in the empty field ("Toevoegen").',
			type: 'string',
		},
	},
};
