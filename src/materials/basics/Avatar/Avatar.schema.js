export const avatarSchema = {
	title: 'Avatar',
	type: 'object',
	additionalProperties: false,
	properties: {
		src: {
			description: 'The member\'s photo: in the dashboard their Discord photo, on the site the photo on their card. Defaults to none: the letters of the name show, or Amelia without a name.',
			type: 'string',
		},
		name: {
			description: 'The member\'s name, for the letters shown without a photo: \'Name Surname\' shows "NS".',
			type: 'string',
		},
		alt: {
			description: 'What the photo shows, for screen readers. Usually empty, because the name stands next to it. Defaults to \'\'.',
			type: 'string',
		},
		size: {
			description: 'The diameter in pixels. Defaults to 40.\n\nThe diameters an avatar comes in, in pixels: 24 in a dashboard row or table, 32 in a row of faces or a person chip, 40 in a list item or the user chip, 48 beside a name (who wrote a post), 64 on a profile.',
			enum: [24, 32, 40, 48, 64],
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
