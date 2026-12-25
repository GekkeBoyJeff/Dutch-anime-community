export const goldLinesSchema = {
	title: 'GoldLines',
	type: 'object',
	additionalProperties: false,
	properties: {
		variant: {
			description: 'What the lines stand behind: a member card among other things, a member card on its own stage, Amelia on the splash screen, or a photo drawn as a print. A card\'s lines have one size at every width; the print\'s are as wide as what holds them, unless whoever places them sets an inline-size on the root class.',
			enum: ['card', 'stage', 'splash', 'print'],
		},
	},
};
