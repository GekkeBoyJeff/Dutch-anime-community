export const stepBarSchema = {
	title: 'StepBar',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'count'],
	properties: {
		value: {
			description: 'How many steps are filled: the one on screen counts too.',
			type: 'number',
		},
		count: {
			description: 'How many steps there are.',
			type: 'number',
		},
	},
};
