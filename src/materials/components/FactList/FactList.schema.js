import { buttonSchema } from '@/materials/basics/Button/Button.schema';

export const factListSchema = {
	title: 'FactList',
	type: 'object',
	additionalProperties: false,
	properties: {
		items: {
			description: 'The rows, in the order they are read.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['label', 'value'],
				properties: {
					label: {
						description: 'The short label in front: \'Leeftijd\', \'13:00\', \'Gebouwd door\'. In the \'two-column\' list it may be empty: the value then stands across both columns as plain text.',
						type: 'string',
					},
					value: {
						description: 'What it says: \'Iedereen, onder de 16 met toestemming van je ouders.\'.',
						type: 'string',
					},
					url: {
						description: 'Where the value leads, such as the site of a con.',
						type: 'string',
					},
					isTotal: {
						description: 'Marks the row as a total in the \'end-value\' list: the label medium and as dark as the value. Defaults to false.',
						type: 'boolean',
					},
					tone: {
						description: 'Colours the value in the \'end-value\' list: green for a gain (\'positive\'), red for a loss (\'negative\'). Defaults to none.',
						enum: ['positive', 'negative'],
					},
					action: {
						...buttonSchema,
						description: 'A button at the end of the row in the \'stacked\' list, such as one that copies a phone number.',
					},
				},
			},
		},
		variant: {
			description: 'How the rows look: \'standard\', a medium label beside a softer value, with a line above and below every row; \'strong-value\', a small grey label beside a medium value, with more room per row, no line above the first row or below the last, and on a phone the label above its value; \'end-value\', small type with a grey label and its medium value at the end of the line, and a line only between the rows; or \'grid\', the facts two by two without lines, each a small grey label above its medium value; or \'label-column\', small type with a grey label in a column of one fixed width beside its dark value and a line above every row, and on a phone the label above its medium value with a line under every row; or \'stacked\', one column of rows, each a small grey label above its value, with a line between the rows; or \'two-column\', the facts two by two from the tablet up and under each other on a phone, each a small grey label above its value in plain text, and a fact without a label across both columns. Defaults to \'standard\'.',
			enum: [
				'standard',
				'strong-value',
				'end-value',
				'grid',
				'label-column',
				'stacked',
				'two-column',
			],
		},
	},
};
