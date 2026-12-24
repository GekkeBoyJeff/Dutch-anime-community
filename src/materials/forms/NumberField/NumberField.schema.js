export const numberFieldSchema = {
	title: 'NumberField',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'onValueChange'],
	properties: {
		value: {
			description: 'The value; null means empty.',
			anyOf: [
				{
					type: 'number',
				},
				{
					type: 'null',
				},
			],
		},
		onValueChange: {
			description: 'Called on every change with the new value (null when cleared).',
			kind: 'function',
		},
		min: {
			description: 'The smallest allowed value; defaults to no limit.',
			type: 'number',
		},
		max: {
			description: 'The largest allowed value; defaults to no limit.',
			type: 'number',
		},
		step: {
			description: 'How much the buttons and arrow keys change the value; defaults to 1.',
			type: 'number',
		},
		isMoney: {
			description: 'Shows the number as an amount in euros ("€ 12,50"). An amount is typed, so it gets no − and + buttons. Defaults to false.',
			type: 'boolean',
		},
		disabled: {
			description: 'Blocks interaction and dims the control; defaults to false.',
			type: 'boolean',
		},
		readOnly: {
			description: 'Shows the value but does not let it change; defaults to false.',
			type: 'boolean',
		},
		size: {
			description: 'How tall it is: default, small or compact, the same as TextInput (see TextInputSize), or large for an amount that stands out, with its number as large as a title. Defaults to default.',
			enum: ['compact', 'default', 'large', 'small'],
		},
	},
};
