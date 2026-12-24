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
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
