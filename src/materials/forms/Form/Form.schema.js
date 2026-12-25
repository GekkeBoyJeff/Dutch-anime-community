export const formSchema = {
	title: 'Form',
	type: 'object',
	additionalProperties: false,
	required: ['onSubmit'],
	properties: {
		onSubmit: {
			description: 'Called with the values once every Field is valid, keyed by the `name` of each Field. The page does not reload.',
			kind: 'function',
		},
		className: {
			description: 'Extra classes on the `<form>`.',
			type: 'string',
		},
		children: {
			description: 'The Fields and the submit button.',
			kind: 'node',
		},
		ref: {
			description: 'Ref to the `<form>` element. In React 19 a ref is a plain prop, so no forwardRef is needed.',
			kind: 'ref',
		},
	},
};
