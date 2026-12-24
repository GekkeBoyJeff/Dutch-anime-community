import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { textInputSchema } from '@/materials/forms/TextInput/TextInput.schema';

export const selectSchema = {
	title: 'Select',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'onValueChange'],
	properties: {
		items: {
			description: 'The choices, as a flat list or in groups with a heading; defaults to [].',
			type: 'array',
			items: {
				anyOf: [
					{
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
						},
					},
					{
						type: 'object',
						additionalProperties: false,
						required: ['label', 'items'],
						properties: {
							label: {
								description: 'The heading text.',
								type: 'string',
							},
							items: {
								description: 'The choices under this heading.',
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
									},
								},
							},
						},
					},
				],
			},
		},
		size: {
			...textInputSchema.properties.size,
			description: 'default (52 high), small (46 high, the dashboard\'s forms) or compact (36 high, a narrow panel full of fields), the same as TextInput. Defaults to default.',
		},
		variant: {
			description: 'How the select looks: field (the box of a text field) or chip (a cream chip without a line, the chosen option heavier with the arrow right after it, 36 high from the tablet width up and 44 below it, where a thumb needs that: a choice above a list, such as the mailbox on "Berichten › Mail"; it takes no size). Defaults to field.',
			enum: ['field', 'chip'],
		},
		placeholder: {
			description: 'Text shown while nothing is chosen.',
			type: 'string',
		},
		value: {
			description: 'The chosen value, or null while nothing is chosen.',
			anyOf: [
				{
					type: 'string',
				},
				{
					type: 'null',
				},
			],
		},
		onValueChange: {
			description: 'Called with the new value when the choice changes.',
			kind: 'function',
		},
		name: {
			description: 'The key the value is submitted under in a form.',
			type: 'string',
		},
		disabled: {
			description: 'Blocks interaction and dims the control; defaults to false.',
			type: 'boolean',
		},
		required: {
			description: 'A value must be chosen before the form can be submitted; defaults to false.',
			type: 'boolean',
		},
		ariaLabel: {
			description: 'Accessible name, needed when there is no visible label.',
			type: 'string',
		},
		className: {
			description: 'Extra classes on the trigger.',
			type: 'string',
		},
	},
};
