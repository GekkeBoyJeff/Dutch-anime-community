export const announcementBarSchema = {
	title: 'AnnouncementBar',
	type: 'object',
	additionalProperties: false,
	required: ['text'],
	properties: {
		lead: {
			description: 'The first part, shown bold, e.g. "Dutch Comic Con winter".',
			type: 'string',
		},
		text: {
			description: 'The rest of the line, e.g. "· kom langs bij stand 4.112".',
			type: 'string',
		},
		action: {
			description: 'An optional link after the text.\n\nThe link at the end of the bar.',
			type: 'object',
			additionalProperties: false,
			required: ['value', 'url'],
			properties: {
				value: {
					description: 'The link text, e.g. "Bekijk".',
					type: 'string',
				},
				url: {
					description: 'Where it goes: a page of the site or a full address.',
					type: 'string',
				},
			},
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
