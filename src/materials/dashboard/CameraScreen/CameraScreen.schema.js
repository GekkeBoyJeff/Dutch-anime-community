import { buttonSchema } from '@/materials/basics/Button/Button.schema';
import { tagSchema } from '@/materials/basics/Tag/Tag.schema';

export const cameraScreenSchema = {
	title: 'CameraScreen',
	type: 'object',
	additionalProperties: false,
	required: ['title', 'onClose', 'children'],
	properties: {
		title: {
			description: 'What the screen is for, in the bar and for a screen reader ("Foto van je bon").',
			type: 'string',
		},
		onClose: {
			description: 'Closes the screen.',
			kind: 'function',
		},
		action: {
			...buttonSchema,
			description: 'A round button at the end of the bar ("Zoek op gebruikersnaam"), with its icon and its name for a screen reader.',
		},
		tag: {
			...tagSchema,
			description: 'A pill about what the camera counts for ("Dutch Comic Con winter · 63 vandaag"): under the bar on a phone and a tablet, in it on a computer.',
		},
		children: {
			description: 'What the screen holds under its bar.',
			kind: 'node',
		},
		className: {
			description: 'Extra class names on the root element, for the consumer\'s own styling.',
			type: 'string',
		},
	},
};
