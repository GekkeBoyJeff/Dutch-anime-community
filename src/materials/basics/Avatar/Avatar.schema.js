export const avatarSchema = {
	title: 'Avatar',
	type: 'object',
	additionalProperties: false,
	properties: {
		src: {
			description: 'The member\'s photo: the photo on their card on the site, and in the dashboard in the faces of who comes that a member sees and in "Kaart scannen"; their Discord photo elsewhere in the dashboard, the event team\'s list included. Defaults to none: the letters of the name show, or Amelia without a name.',
			type: 'string',
		},
		name: {
			description: 'The member\'s name, for the letters shown without a photo: \'Name Surname\' shows "NS".',
			type: 'string',
		},
		alt: {
			description: 'What the photo shows, for screen readers. Usually empty, because the name stands next to it.',
			type: 'string',
		},
		size: {
			description: 'The diameter in pixels: 24 in a dashboard row or table, 32 in a row of faces or a person chip, 40 in a list item or the user chip, 48 beside a name (who wrote a post), 64 on a profile.',
			enum: [24, 32, 40, 48, 64],
		},
	},
};
