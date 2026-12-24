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
	},
};
