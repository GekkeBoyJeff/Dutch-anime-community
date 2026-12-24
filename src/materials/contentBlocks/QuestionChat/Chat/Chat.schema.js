import { mediaSchema } from '@/materials/basics/Media/Media.schema';
import { chatMessageSchema } from '@/materials/components/ChatMessage/ChatMessage.schema';

export const chatSchema = {
	title: 'Chat',
	type: 'object',
	additionalProperties: false,
	properties: {
		channel: {
			description: 'The channel on top, without the hash: \'welkom\'. Leave it out for no bar on top.',
			type: 'string',
		},
		items: {
			description: 'The messages, top to bottom.',
			type: 'array',
			items: chatMessageSchema,
		},
		media: {
			...mediaSchema,
			description: 'A picture that rests on the window\'s top edge, near the right: Amelia peeking over it.',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
