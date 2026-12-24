import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const filterMenuSchema = {
	title: 'FilterMenu',
	type: 'object',
	additionalProperties: false,
	required: [
		'open',
		'onOpenChange',
		'sections',
		'value',
		'onValueChange',
		'searchPlaceholder',
		'resultCount',
	],
	properties: {
		open: {
			description: 'Whether the choices are open. The page keeps track of it, because on a phone its own button opens them.',
			type: 'boolean',
		},
		onOpenChange: {
			description: 'Called with whether the choices open or close.',
			kind: 'function',
		},
		sections: {
			description: 'The sections of choices; a section without choices is left out.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['heading', 'items'],
				properties: {
					heading: {
						description: 'The heading over the section ("Mailbox").',
						type: 'string',
					},
					items: {
						description: 'Its choices. Their values are unique across all sections.',
						type: 'array',
						items: {
							type: 'object',
							additionalProperties: false,
							required: ['value'],
							properties: {
								value: {
									description: 'The value that is submitted when this option is chosen.',
									type: 'string',
								},
								label: {
									description: 'The text shown for the option. Defaults to the value.',
									type: 'string',
								},
								icon: {
									...iconSchema.properties.name,
									description: 'An icon before the text, in the list and in the field once it is chosen.',
								},
								disabled: {
									description: 'Makes this option impossible to choose. Defaults to false.',
									type: 'boolean',
								},
								description: {
									description: 'A line under the label; on a disabled row, why it cannot be selected.',
									type: 'string',
								},
								detail: {
									description: 'A short text at the end, such as an amount or how many rows a filter matches.',
									type: 'string',
								},
								avatar: {
									...avatarSchema,
									description: 'A member\'s face between the box and the label, when the options are people.',
								},
								chip: {
									description: 'The text of its chip under the button, when that is shorter than its label ("info@" for a whole mail address). Defaults to the label.',
									type: 'string',
								},
							},
						},
					},
				},
			},
		},
		value: {
			description: 'The values of the chosen choices; an empty list when none is chosen.',
			type: 'array',
			items: {
				type: 'string',
			},
		},
		onValueChange: {
			description: 'Called with the new list of chosen values.',
			kind: 'function',
		},
		searchPlaceholder: {
			description: 'The grey text in the search over the choices ("Zoek een mailbox of onderwerp").',
			type: 'string',
		},
		resultCount: {
			description: 'How many rows the chosen choices leave, on the button that closes the sheet on a phone ("Laat 6 zien").',
			type: 'number',
		},
	},
};
