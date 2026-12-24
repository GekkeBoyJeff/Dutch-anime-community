export const letterMarkSchema = {
	title: 'LetterMark',
	type: 'object',
	additionalProperties: false,
	required: ['value', 'tone'],
	properties: {
		value: {
			description: 'The short name: \'DCC\'. A longer one makes the square wider.',
			type: 'string',
		},
		tone: {
			description: 'The colour of the square (see LETTER_MARK_TONES).',
			enum: ['plum', 'purple', 'blue', 'teal', 'green', 'yellow', 'orange', 'red'],
		},
		src: {
			description: 'The address of its logo, which stands in place of the letters. Defaults to none: the letters show.',
			type: 'string',
		},
		size: {
			description: 'The width and height in pixels. Defaults to 40.\n\nThe widths a letter mark comes in, in pixels: 32 in a row of search results, 40 in a table row, 48 in a preview and a card of a list, 52 beside a text field, as high as that field, and 56 in a page\'s header.',
			enum: [32, 40, 48, 52, 56],
		},
	},
};
