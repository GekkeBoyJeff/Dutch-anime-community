import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';
import { iconSchema } from '@/materials/basics/Icon/Icon.schema';
import { checkboxSchema } from '@/materials/forms/Checkbox/Checkbox.schema';

export const checkboxGroupSchema = {
	title: 'CheckboxGroup',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'onValueChange'],
	properties: {
		items: {
			description: 'The checkboxes to show; defaults to [].',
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
				},
			},
		},
		value: {
			description: 'The values of the ticked checkboxes; an empty list when none is ticked.',
			type: 'array',
			items: {
				type: 'string',
			},
		},
		onValueChange: {
			description: 'Called with the new list of ticked values.',
			kind: 'function',
		},
		disabled: {
			description: 'Disables every checkbox in the group; defaults to false.',
			type: 'boolean',
		},
		variant: {
			...checkboxSchema.properties.variant,
			description: 'The look of every checkbox: boxes with a label, or selectable rows (see CheckboxVariant). Defaults to default.',
		},
		size: {
			...checkboxSchema.properties.size,
			description: 'How large every checkbox is (see CheckboxSize). Defaults to default.',
		},
		boxPosition: {
			...checkboxSchema.properties.boxPosition,
			description: 'On which side of its label the box of every card stands (see CheckboxBoxPosition). Defaults to start.',
		},
		isSideBySide: {
			description: 'Puts cards side by side, two in a row at every width, such as what DAC does at a con. Defaults to false: one under the other.',
			type: 'boolean',
		},
		isDivided: {
			description: 'Draws a line above, between and below the checkboxes, so they read as one list of rows. Defaults to false.',
			type: 'boolean',
		},
		ariaLabel: {
			description: 'Accessible name for the group; use this or aria-labelledby.',
			type: 'string',
		},
		'aria-labelledby': {
			description: 'The id of a visible heading that names the group; use this or ariaLabel.',
			type: 'string',
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
	},
};
