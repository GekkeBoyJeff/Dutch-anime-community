import { fn } from 'storybook/test';

import { demoImage } from '@/materials/materialsStoryData';

import EventPhotoField from './EventPhotoField';

const meta = {
	title: 'Dashboard/Events/EventPhotoField',
	component: EventPhotoField,
	parameters: {
		column: 7,
	},
	args: {
		// A stored photo: its path in the bucket event-photos, shown from the demo picture Storybook serves.
		photo: {
			path: 'samen-naar-de-bios.webp',
			previewUrl: demoImage.src,
		},
		onChange: fn(),
	},
};

export default meta;

export const Default = {};

export const NoPhoto = {
	args: {
		photo: undefined,
	},
};
