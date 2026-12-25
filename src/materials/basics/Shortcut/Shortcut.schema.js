export const shortcutSchema = {
	title: 'Shortcut',
	type: 'object',
	additionalProperties: false,
	required: ['value'],
	properties: {
		value: {
			description: 'The key, as it is printed on the keyboard: \'esc\', \'↵\', \'⌘K\'.',
			type: 'string',
		},
	},
};
