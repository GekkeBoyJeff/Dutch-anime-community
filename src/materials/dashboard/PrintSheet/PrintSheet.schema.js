export const printSheetSchema = {
	title: 'PrintSheet',
	type: 'object',
	additionalProperties: false,
	required: ['children', 'onDone'],
	properties: {
		children: {
			description: 'What goes on paper: the A4 page or pages.',
			kind: 'node',
		},
		onDone: {
			description: 'Called once the print dialog closes, printed or not, to take the sheet away again.',
			kind: 'function',
		},
		className: {
			description: 'The class of the module\'s own print styles (\'year-overview-print\').',
			type: 'string',
		},
	},
};
