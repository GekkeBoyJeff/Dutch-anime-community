export const copyLinkSchema = {
	title: 'CopyLink',
	type: 'object',
	additionalProperties: false,
	required: ['url'],
	properties: {
		url: {
			description: 'The full address to copy ("https://dutchanimecommunity.nl/events/dcc-winter").',
			type: 'string',
		},
		className: {
			description: 'Extra classes on the root element.',
			type: 'string',
		},
	},
};
