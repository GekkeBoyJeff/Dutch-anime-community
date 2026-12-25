import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const searchFieldSchema = {
	title: 'SearchField',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'placeholder', 'ariaLabel', 'onValueChange'],
	properties: {
		value: {
			description: 'What was typed.',
			type: 'string',
		},
		placeholder: {
			description: 'The grey text in the empty field.',
			type: 'string',
		},
		ariaLabel: {
			description: 'What the field is for, for a screen reader.',
			type: 'string',
		},
		onValueChange: {
			description: 'Called with what was typed.',
			kind: 'function',
		},
		results: {
			description: 'What it finds as you type. Defaults to none: the field only filters the page as you type.',
			type: 'object',
			additionalProperties: false,
			required: ['sections', 'emptyText'],
			properties: {
				sections: {
					description: 'The sections; a section without results is left out.',
					type: 'array',
					items: {
						description: 'The things it found of one kind, under their heading ("Mails").',
						type: 'object',
						additionalProperties: false,
						required: ['heading', 'items'],
						properties: {
							heading: {
								type: 'string',
							},
							items: {
								type: 'array',
								items: {
									type: 'object',
									additionalProperties: false,
									required: ['key', 'icon', 'title', 'onClick'],
									properties: {
										key: {
											description: 'Unique within the results.',
											type: 'string',
										},
										icon: {
											...iconSchema.properties.name,
											description: 'The icon before it, the kind of thing it is.',
										},
										title: {
											description: 'What it is ("Jaarbeurs Utrecht", a subject).',
											type: 'string',
										},
										text: {
											description: 'The line under it ("3 adressen · 6 mails", who wrote and the text around the typed word).',
											type: 'string',
										},
										kind: {
											description: 'What kind of thing it is, as a small label at the end ("Organisatie"), for a result that narrows the list to all of its own; on a phone an arrow stands there instead.',
											type: 'string',
										},
										detail: {
											description: 'A time at the end ("11:02").',
											type: 'string',
										},
										onClick: {
											description: 'Called when it is chosen, with a click or Enter.',
											kind: 'function',
										},
									},
								},
							},
						},
					},
				},
				emptyText: {
					description: 'What it looked through, under "Niets gevonden voor …" on a phone when it found nothing; on a larger screen the page says so in its list.',
					type: 'string',
				},
				action: {
					description: 'The line at the foot that puts every match in the page\'s list ("Alle 6 mails met ‘jaarbeurs’").',
					type: 'object',
					additionalProperties: false,
					required: ['value', 'onClick'],
					properties: {
						value: {
							type: 'string',
						},
						onClick: {
							kind: 'function',
						},
					},
				},
			},
		},
		chip: {
			description: 'The chosen thing that narrows the search, as a chip in the field, and taking it off.',
			type: 'object',
			additionalProperties: false,
			required: ['value', 'icon', 'onRemove'],
			properties: {
				value: {
					type: 'string',
				},
				icon: iconSchema.properties.name,
				onRemove: {
					kind: 'function',
				},
			},
		},
	},
};
