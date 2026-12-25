import { mediaSchema } from '@/materials/basics/Media/Media.schema';

export const photoPlaceholderSchema = {
	title: 'PhotoPlaceholder',
	type: 'object',
	additionalProperties: false,
	properties: {
		media: {
			...mediaSchema,
			description: 'The photo (see MediaProps), shown at the size and ratio below instead of the placeholder when it has an address. Defaults to none: the placeholder shows.',
		},
		name: {
			description: 'Which picture shows (see PhotoPlaceholderName). Without one only the grey frame shows.\n\nWhich picture stands in for the photo: a TV on lilac for something online, Amelia (the DAC mascot) waving on lilac for something creative, and on the site Amelia in a pose of her own on a soft colour (dusk, clay, butter or sage), so an agenda of events without photos is not one picture over and over.',
			enum: ['online', 'creative', 'dusk', 'clay', 'butter', 'sage'],
		},
		size: {
			...mediaSchema.properties.size,
			description: 'The frame\'s largest width per screen width, as on the Media it stands in for; the drawing of Amelia is loaded at the width that fits it. Defaults to none: the drawing as it is.',
		},
		ratio: {
			description: 'The frame\'s shape, as on Media: one for every screen width, or one per screen. Defaults to \'16by10\'.\n\nOne value for every screen width, or one per screen such as `{ default: x, desktop: y }`: x on a phone and a tablet, y on a desktop. `default` is the phone; each value holds from that width up, until a wider one sets another.',
			anyOf: [
				{
					enum: [
						'1by1',
						'2by3',
						'3by1',
						'3by4',
						'4by3',
						'4by5',
						'9by4',
						'16by7',
						'16by9',
						'16by10',
					],
				},
				{
					type: 'object',
					additionalProperties: false,
					properties: {
						default: {
							enum: [
								'1by1',
								'4by3',
								'3by4',
								'2by3',
								'4by5',
								'16by10',
								'16by9',
								'16by7',
								'9by4',
								'3by1',
							],
						},
						tablet: {
							enum: [
								'1by1',
								'4by3',
								'3by4',
								'2by3',
								'4by5',
								'16by10',
								'16by9',
								'16by7',
								'9by4',
								'3by1',
							],
						},
						desktop: {
							enum: [
								'1by1',
								'4by3',
								'3by4',
								'2by3',
								'4by5',
								'16by10',
								'16by9',
								'16by7',
								'9by4',
								'3by1',
							],
						},
					},
				},
			],
		},
	},
};
