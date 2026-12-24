export const progressSchema = {
	title: 'Progress',
	type: 'object',
	additionalProperties: false,
	properties: {
		value: {
			description: 'How far along it is, from 0 to max. Defaults to none: it is not known, such as while signing in.',
			type: 'number',
		},
		max: {
			description: 'The value that means "done". Defaults to 100.',
			type: 'number',
		},
		ariaLabel: {
			description: 'What is loading, for screen readers, e.g. \'Upload progress\'.',
			type: 'string',
		},
	},
};
