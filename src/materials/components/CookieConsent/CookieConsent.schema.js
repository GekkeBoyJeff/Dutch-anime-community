export const cookieConsentSchema = {
	title: 'CookieConsent',
	type: 'object',
	additionalProperties: false,
	properties: {
		items: {
			description: 'The kinds of cookie the visitor can switch on or off in the preferences panel. Without any, the bar only offers accept and reject. Essential cookies are always on and need no entry.',
			type: 'array',
			items: {
				type: 'object',
				additionalProperties: false,
				required: ['id', 'label'],
				properties: {
					id: {
						description: 'The key saved in the visitor\'s choice. Keep it the same over time.',
						type: 'string',
					},
					label: {
						description: 'The name shown in the preferences panel.',
						type: 'string',
					},
					text: {
						description: 'A short line about what this kind of cookie is for.',
						type: 'string',
					},
					isOnByDefault: {
						description: 'Ticked when the panel opens. The visitor can still untick it. Defaults to false.',
						type: 'boolean',
					},
				},
			},
		},
	},
};
