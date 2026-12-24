export const skeletonSchema = {
	title: 'Skeleton',
	type: 'object',
	additionalProperties: false,
	properties: {
		width: {
			description: 'The width, as any CSS length. Defaults to the full width.',
			type: 'string',
		},
		height: {
			description: 'The height, as any CSS length. Defaults to one line of text.',
			type: 'string',
		},
	},
};
