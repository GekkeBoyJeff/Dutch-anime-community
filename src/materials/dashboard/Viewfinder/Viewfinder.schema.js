import { iconSchema } from '@/materials/basics/Icon/Icon.schema';

export const viewfinderSchema = {
	title: 'Viewfinder',
	type: 'object',
	additionalProperties: false,
	required: ['videoRef', 'hint'],
	properties: {
		videoRef: {
			description: 'The video element the camera\'s stream goes into (useBackCamera or useQrCamera gives it).',
			kind: 'ref',
		},
		hint: {
			description: 'The line under the frame that says what to do once the picture plays ("Leg de bon plat en houd hem in het kader"); until then the line says "Camera starten…".',
			type: 'string',
		},
		icon: {
			...iconSchema.properties.name,
			description: 'An icon in the frame instead of the picture, while the camera is off (\'camera\' before it is turned on, \'camera-off\' when the browser refused it). Defaults to none: the camera is on.',
		},
		tone: {
			description: 'The colour of the corners, for what the camera just read: \'good\' when it worked, \'red\' when it did not. Defaults to \'yellow\': the camera is looking.\n\nThe colours the frame\'s corners take: \'yellow\' while looking, \'good\' when what it read worked, \'red\' when not.',
			enum: ['yellow', 'good', 'red'],
		},
		children: {
			description: 'What stands under the dim frame instead of the hint while the camera is off: what the camera is for, or how to allow it.',
			kind: 'node',
		},
	},
};
