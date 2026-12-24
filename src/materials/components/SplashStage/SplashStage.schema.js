export const splashStageSchema = {
	title: 'SplashStage',
	type: 'object',
	additionalProperties: false,
	properties: {
		greeting: {
			description: 'What Amelia says while she hops: \'Hoi!\'. Defaults to none: she stands still and says nothing.',
			type: 'string',
		},
		isLeaving: {
			description: 'Whether the scene makes way for what is behind it once she has said it: the circle fades where it stands and the lines fly past. Defaults to false.',
			type: 'boolean',
		},
	},
};
