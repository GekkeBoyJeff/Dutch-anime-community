import { avatarSchema } from '@/materials/basics/Avatar/Avatar.schema';

export const chatMessageSchema = {
	title: 'ChatMessage',
	type: 'object',
	additionalProperties: false,
	required: ['name', 'text'],
	properties: {
		name: {
			description: 'Who wrote it: \'Noor\', or \'Amelia\'.',
			type: 'string',
		},
		avatar: {
			...avatarSchema,
			description: 'Their face: a photo, or Amelia\'s drawing for the DAC bot. Without a photo it shows the letters of the name.',
		},
		time: {
			description: 'When it was sent: \'19:42\'.',
			type: 'string',
		},
		text: {
			description: 'What they wrote. May contain `<strong>` for a word in bold.',
			type: 'string',
		},
		isBot: {
			description: 'Whether a bot wrote it, shown with the small tag "Bot" beside the name and the class is-bot on the root, for a consumer that sets bot messages apart. Defaults to false.',
			type: 'boolean',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
