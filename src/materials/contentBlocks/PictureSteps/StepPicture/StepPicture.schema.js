export const stepPictureSchema = {
	title: 'StepPicture',
	anyOf: [
		{
			description: 'Step 1: the invite to the Discord server.',
			type: 'object',
			additionalProperties: false,
			required: ['step', 'server', 'online', 'members', 'button'],
			properties: {
				step: {
					description: 'Which step this is.',
					enum: ['invite'],
				},
				server: {
					description: 'The server\'s name: \'Dutch Anime Community\'.',
					type: 'string',
				},
				online: {
					description: 'How many are online: \'1.000+ online\'.',
					type: 'string',
				},
				members: {
					description: 'How many members there are: \'4.500+ leden\'.',
					type: 'string',
				},
				button: {
					description: 'The words on the button: \'Lid worden\'.',
					type: 'string',
				},
			},
		},
		{
			description: 'Step 2: the rules, the box to tick and the roles to pick.',
			type: 'object',
			additionalProperties: false,
			required: ['step', 'channel', 'rules', 'agreement', 'question', 'roles'],
			properties: {
				step: {
					description: 'Which step this is.',
					enum: ['rules'],
				},
				channel: {
					description: 'The channel: \'# regels\'.',
					type: 'string',
				},
				rules: {
					description: 'The first rules: \'Wees aardig, ook als grap.\'.',
					type: 'array',
					items: {
						type: 'string',
					},
				},
				agreement: {
					description: 'The line beside the ticked box: \'Ik heb de regels gelezen\'.',
					type: 'string',
				},
				question: {
					description: 'The question above the roles: \'Kies je rollen\'.',
					type: 'string',
				},
				roles: {
					description: 'The roles to pick from, some of them shown picked.',
					type: 'array',
					items: {
						type: 'object',
						additionalProperties: false,
						required: ['name'],
						properties: {
							name: {
								description: 'The role\'s name: \'Anime\'.',
								type: 'string',
							},
							isPicked: {
								description: 'Shows the role picked, with a tick. Defaults to false.',
								type: 'boolean',
							},
						},
					},
				},
			},
		},
		{
			description: 'Step 3: a chat in #general, someone asks and a newcomer answers.',
			type: 'object',
			additionalProperties: false,
			required: ['step', 'channel', 'messages'],
			properties: {
				step: {
					description: 'Which step this is.',
					enum: ['general'],
				},
				channel: {
					description: 'The channel: \'# general\'.',
					type: 'string',
				},
				messages: {
					description: 'The chat, top to bottom.',
					type: 'array',
					items: {
						type: 'object',
						additionalProperties: false,
						required: ['name', 'text'],
						properties: {
							name: {
								description: 'Who wrote it: \'Name Surname\'.',
								type: 'string',
							},
							text: {
								description: 'What they wrote.',
								type: 'string',
							},
						},
					},
				},
			},
		},
		{
			description: 'Step 4: logging in on the site for your member card.',
			type: 'object',
			additionalProperties: false,
			required: ['step', 'address', 'title', 'text', 'button'],
			properties: {
				step: {
					description: 'Which step this is.',
					enum: ['login'],
				},
				address: {
					description: 'The site\'s address: \'dutchanimecommunity.nl\'.',
					type: 'string',
				},
				title: {
					description: 'The title: \'Log in op de site\'.',
					type: 'string',
				},
				text: {
					description: 'The line under the title: \'Met je Discord-account. Je kaart staat dan klaar.\'.',
					type: 'string',
				},
				button: {
					description: 'The words on the Discord button: \'Inloggen met Discord\'.',
					type: 'string',
				},
			},
		},
	],
};
