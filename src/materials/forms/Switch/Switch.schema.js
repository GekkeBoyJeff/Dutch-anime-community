export const switchSchema = {
	title: 'Switch',
	type: 'object',
	additionalProperties: false,
	required: ['label', 'checked', 'onCheckedChange'],
	properties: {
		label: {
			description: 'What the switch turns on, e.g. "Enquêtes".',
			type: 'string',
		},
		description: {
			description: 'A line under the label on what it does, e.g. "Als er een nieuwe voor je klaarstaat"; defaults to none.',
			type: 'string',
		},
		checked: {
			description: 'Whether it is on.',
			type: 'boolean',
		},
		onCheckedChange: {
			description: 'Called with the new state when the switch flips.',
			kind: 'function',
		},
		disabled: {
			description: 'Blocks interaction and dims the switch; defaults to false.',
			type: 'boolean',
		},
		size: {
			description: 'How big the row is (see SwitchSize). Defaults to default.\n\nHow big the row is: default (a settings row between two hairlines) or compact (smaller type and switch, without the hairlines, for a narrow panel full of fields such as the page editor\'s).',
			enum: ['default', 'compact'],
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
	},
};
