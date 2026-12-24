export const tabsSchema = {
	title: 'Tabs',
	type: 'object',
	additionalProperties: false,
	required: ['items'],
	properties: {
		items: {
			description: 'The tabs, left to right.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['label', 'url'],
				properties: {
					label: {
						description: 'The name of the part of the page ("Rooster").',
						type: 'string',
					},
					url: {
						description: 'Where the part is: a detail\'s ?id=…&deel=rooster, or one of a module\'s pages.',
						type: 'string',
					},
					count: {
						description: 'How many things wait in that part, shown beside the name ("Rooster 2"). Defaults to none: nothing waits.',
						type: 'number',
					},
				},
			},
		},
		value: {
			description: 'The index of the tab of the page you are on.',
			type: 'number',
		},
		ariaLabel: {
			description: 'The name a screen reader reads for the row of tabs ("Onderdelen van Dutch Comic Con winter").',
			type: 'string',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
