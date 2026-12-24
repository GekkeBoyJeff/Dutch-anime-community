export const fieldSchema = {
	title: 'Field',
	type: 'object',
	additionalProperties: false,
	properties: {
		label: {
			description: 'The text above the control, such as "Weergavenaam"; defaults to none.',
			type: 'string',
		},
		labelEmphasis: {
			description: 'A part of the label set in bold where it first stands in it, such as the words to type in "Typ VERWIJDEREN om te bevestigen"; defaults to none.',
			type: 'string',
		},
		description: {
			description: 'A hint under the control, such as "Komt van Discord."; defaults to none. It makes way for the error when there is one.',
			type: 'string',
		},
		count: {
			description: 'How many characters the field holds against the most it may, at the end of the label\'s line and in red when it is over.\n\nHow much a field holds against the most it may (\'25 / 60\').',
			type: 'object',
			additionalProperties: false,
			required: ['value', 'max'],
			properties: {
				value: {
					description: 'How many characters it holds now.',
					type: 'number',
				},
				max: {
					description: 'The most it may hold.',
					type: 'number',
				},
			},
		},
		error: {
			description: 'The message under the control once the field is invalid; defaults to the browser\'s own message.',
			type: 'string',
		},
		name: {
			description: 'The key this field\'s value is submitted under in a form; defaults to the control\'s own name.',
			type: 'string',
		},
		isInvalid: {
			description: 'Forces the error state, for when the check happens outside the field; defaults to false.',
			type: 'boolean',
		},
		layout: {
			description: 'How the field is laid out (see FieldLayout). Defaults to stacked.\n\nHow a field is laid out: \'stacked\', the label above the control and the hint or error under it; or \'row\', a settings row with the label and the hint on the left and the control on the right, between two hairlines, as Switch draws an on/off setting.',
			enum: ['stacked', 'row'],
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
		children: {
			description: 'The control: a TextInput, TextArea, Select, NumberField, or a row that holds one. A small control (size="small", used in the dashboard) makes the label and hint denser too.',
			kind: 'node',
		},
	},
};
