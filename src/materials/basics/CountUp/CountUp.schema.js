export const countUpSchema = {
	title: 'CountUp',
	type: 'object',
	additionalProperties: false,
	required: ['value'],
	properties: {
		value: {
			description: 'The number to count up to, whole: an amount in cents, a share in percents.',
			type: 'number',
		},
		format: {
			description: 'Writes the number, such as formatEuros for cents or formatPercent. Defaults to formatCount: "4.512".',
			kind: 'function',
		},
		duration: {
			description: 'How long the count takes, in milliseconds. Defaults to 1200.',
			type: 'number',
		},
	},
};
