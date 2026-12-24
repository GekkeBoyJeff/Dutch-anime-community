export const spinnerSchema = {
	title: 'Spinner',
	type: 'object',
	additionalProperties: false,
	required: ['ariaLabel'],
	properties: {
		ariaLabel: {
			description: 'What screen readers say while it spins.',
			type: 'string',
		},
	},
};
