export const mediaSchema = {
	title: 'Media',
	type: 'object',
	additionalProperties: false,
	required: ['src'],
	properties: {
		type: {
			description: 'A picture or a video file. Defaults to \'image\'.',
			enum: ['image', 'video'],
		},
		src: {
			description: 'The address of the picture or the video.',
			type: 'string',
		},
		alt: {
			description: 'What it shows, for screen readers; empty for a decorative picture. Defaults to \'\'.',
			type: 'string',
		},
		variant: {
			description: 'framed shows it in a frame of the shape below; plain shows a picture at its own size without a frame, for a logo or an illustration. A video is always framed. Defaults to \'framed\'.',
			enum: ['framed', 'plain'],
		},
		ratio: {
			description: 'The frame\'s shape, or for a plain picture the shape of the file: one for every screen width, or one per screen such as { default: \'1by1\', tablet: \'16by9\' }. Defaults to \'16by10\'.\n\nOne value for every screen width, or one per screen such as `{ default: x, desktop: y }`: x on a phone and a tablet, y on a desktop. `default` is the phone; each value holds from that width up, until a wider one sets another.',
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
		size: {
			description: 'The largest width the picture takes per screen width. With it the browser loads the smallest width of the image that is sharp enough; a plain picture needs it for its width and height. Defaults to none: the file as it is.\n\nThe largest width a picture takes on the screen, in CSS pixels: one number, or one per screen width from the phone up, such as { default: 360, tablet: 720, desktop: 1080 }.',
			anyOf: [
				{
					type: 'number',
				},
				{
					type: 'object',
					additionalProperties: false,
					required: ['default'],
					properties: {
						default: {
							type: 'number',
						},
						tablet: {
							type: 'number',
						},
						desktop: {
							type: 'number',
						},
					},
				},
			],
		},
		mode: {
			description: 'fill crops the picture to fill the frame, or a plain picture\'s root; fit shows all of it. Defaults to \'fill\'.',
			enum: ['fill', 'fit'],
		},
		crop: {
			description: 'The point that stays in view when the frame crops, as a CSS object-position: one for every screen width, or one per screen. Defaults to the top centre, \'50% 0%\', where faces usually are.\n\nOne value for every screen width, or one per screen such as `{ default: x, desktop: y }`: x on a phone and a tablet, y on a desktop. `default` is the phone; each value holds from that width up, until a wider one sets another.',
			anyOf: [
				{
					type: 'string',
				},
				{
					type: 'object',
					additionalProperties: false,
					properties: {
						default: {
							type: 'string',
						},
						tablet: {
							type: 'string',
						},
						desktop: {
							type: 'string',
						},
					},
				},
			],
		},
		poster: {
			description: 'For a video: the picture shown until the video plays. Without autoplay it carries a play button, and the video loads only when that is pressed.',
			type: 'string',
		},
		autoplay: {
			description: 'For a video: plays as soon as it can, muted and looping (browsers only allow autoplay without sound); the poster shows until it starts. Defaults to false.',
			type: 'boolean',
		},
		caption: {
			description: 'One line of text under the frame.',
			type: 'string',
		},
		isEager: {
			description: 'Loads at once and ahead of other pictures, instead of when scrolled into view; only for the first picture on a page. Defaults to false.',
			type: 'boolean',
		},
		isInstant: {
			description: 'Loads with the page and draws in the same frame as it, without fading in: for a small picture that is usually in the browser\'s cache already, such as a face, so it never blinks when you go to another page. Defaults to false.',
			type: 'boolean',
		},
		className: {
			description: 'Extra classes on the figure, for the consumer\'s own placement.',
			type: 'string',
		},
	},
};
