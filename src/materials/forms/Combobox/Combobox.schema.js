import { selectSchema } from '@/materials/forms/Select/Select.schema';

export const comboboxSchema = {
	title: 'Combobox',
	type: 'object',
	additionalProperties: false,
	required: ['items', 'value', 'onValueChange'],
	properties: {
		items: {
			description: 'The options, in the order the list shows them. Base UI shows and searches each one\'s label, or its value when it has none; an option\'s icon is not shown.',
			type: 'array',
			// The second shape of an item of Select is a group; the options in it are what a Combobox lists.
			items: selectSchema.properties.items.items.anyOf[1].properties.items.items,
		},
		value: {
			description: 'The value of the chosen option, or null while nothing is chosen.',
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
			description: 'Called with the new value when the choice changes, and with null when the field is cleared.',
			kind: 'function',
		},
		placeholder: {
			description: 'Text in the field while nothing is typed or chosen, such as "Zoek je provincie".',
			type: 'string',
		},
		ariaLabel: {
			description: 'Accessible name for the field; use this or aria-labelledby. The field needs one of the two.',
			type: 'string',
		},
		'aria-labelledby': {
			description: 'The id of a visible heading that names the field, such as the question it answers; use this or ariaLabel.',
			type: 'string',
		},
	},
};
