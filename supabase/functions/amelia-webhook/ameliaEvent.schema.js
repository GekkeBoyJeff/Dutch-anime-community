const discordIdSchema = {
	description: 'A Discord ID (a "snowflake"): 17 to 20 digits, as text. The words a schema may use have no pattern, so index.ts checks the digits itself (isDiscordId).',
	type: 'string',
};

const memberFileEntrySchema = {
	description: 'One person of the Discord server, as save_member_file() reads them.',
	type: 'object',
	additionalProperties: true,
	required: ['discord_id', 'name', 'handle', 'in_server'],
	properties: {
		discord_id: discordIdSchema,
		name: {
			description: 'Their name in the server.',
			type: 'string',
		},
		handle: {
			description: 'Their Discord handle.',
			type: 'string',
		},
		in_server: {
			description: 'Whether they are in the server now.',
			type: 'boolean',
		},
		avatar_url: {
			description: 'The address of their Discord photo, a text; save_member_file() keeps any value as its text.',
			kind: 'any',
		},
		joined_at: {
			description: 'When they joined the server, a moment as text; save_member_file() refuses one it cannot read.',
			kind: 'any',
		},
		last_seen_at: {
			description: 'When Amelia last saw them, a moment as text; save_member_file() refuses one it cannot read.',
			kind: 'any',
		},
	},
};

export const ameliaEventSchema = {
	description: 'What Amelia hands over from Discord, one event per message.',
	anyOf: [
		{
			description: 'The member file: everyone in the server, saved with save_member_file().',
			type: 'object',
			additionalProperties: true,
			required: ['type', 'members'],
			properties: {
				type: { enum: ['members'] },
				members: {
					type: 'array',
					items: memberFileEntrySchema,
				},
			},
		},
		{
			description: 'A ban that Discord lifted: the member\'s standing ban ends.',
			type: 'object',
			additionalProperties: true,
			required: ['type', 'discord_id'],
			properties: {
				type: { enum: ['unban'] },
				discord_id: discordIdSchema,
			},
		},
		{
			description: 'A member\'s roles changed: their rank follows them, as in discord-sync.',
			type: 'object',
			additionalProperties: true,
			required: ['type', 'discord_id', 'role_ids'],
			properties: {
				type: { enum: ['role_change'] },
				discord_id: discordIdSchema,
				role_ids: {
					description: 'The IDs of their Discord roles, as text. An item of another kind matches no rank role, so it passes.',
					type: 'array',
					items: { kind: 'any' },
				},
			},
		},
	],
};
