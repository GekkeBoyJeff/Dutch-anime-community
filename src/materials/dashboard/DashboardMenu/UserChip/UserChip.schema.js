export const userChipSchema = {
	title: 'UserChip',
	type: 'object',
	additionalProperties: false,
	required: ['name'],
	properties: {
		name: {
			description: 'The member\'s name, beside the photo.',
			type: 'string',
		},
		detail: {
			description: 'A second line under the name, any short text, such as a rank with its roles ("Yakuza · penningmeester"). Defaults to none.',
			type: 'string',
		},
		avatarUrl: {
			description: 'The member\'s Discord photo. Without it Amelia shows.',
			type: 'string',
		},
		url: {
			description: 'Where it goes, when it is a link (e.g. to "Jij"). Defaults to none: then it is not a link.',
			type: 'string',
		},
		layout: {
			description: 'What it shows, for every width or per width (see UserChipLayout). Defaults to the photo on a phone and the photo with the name from a tablet up.\n\nOne value for every screen width, or one per screen such as `{ default: 12, tablet: 6, desktop: 4 }`. `default` is the phone; each value holds from that width up, until a wider one sets another.',
			anyOf: [
				{
					enum: ['face', 'name'],
				},
				{
					type: 'object',
					additionalProperties: false,
					properties: {
						default: {
							enum: ['face', 'name'],
						},
						tablet: {
							enum: ['face', 'name'],
						},
						desktop: {
							enum: ['face', 'name'],
						},
					},
				},
			],
		},
	},
};
