export const videoLightboxSchema = {
	title: 'VideoLightbox',
	type: 'object',
	additionalProperties: false,
	required: ['open', 'onOpenChange'],
	properties: {
		open: {
			description: 'Whether the lightbox is open. The parent keeps track of it.',
			type: 'boolean',
		},
		onOpenChange: {
			description: 'Called with the new state every time it opens or closes (Escape, a click on the backdrop, the close button).',
			kind: 'function',
		},
		src: {
			description: 'The address of the video file.',
			type: 'string',
		},
		poster: {
			description: 'A picture behind the video, shown until the video\'s first frame is there.',
			type: 'string',
		},
		title: {
			description: 'The video\'s title, read out by screen readers.',
			type: 'string',
		},
	},
};
