export const fileTilesSchema = {
	title: 'FileTiles',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The files, in the order they show.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['key', 'name', 'onOpen'],
				properties: {
					key: {
						description: 'A key that stays the same for this file.',
						type: 'string',
					},
					name: {
						description: 'The file\'s name ("Plattegrond hal 7.pdf").',
						type: 'string',
					},
					sub: {
						description: 'A line under the name ("880 kB · Openen").',
						type: 'string',
					},
					isPending: {
						description: 'Whether the file is on its way after a click on it: a spinner takes the place of its icon and "Wordt opgehaald…" the place of its line, and a second click waits. Defaults to false.',
						type: 'boolean',
					},
					onOpen: {
						description: 'Opens the file.',
						kind: 'function',
					},
					onRemove: {
						description: 'Takes the file out, from a cross at its end, such as a file chosen for a mail. Defaults to none: no cross.',
						kind: 'function',
					},
				},
			},
		},
	},
};
