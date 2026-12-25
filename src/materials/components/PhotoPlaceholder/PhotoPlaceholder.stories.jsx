import { demoImage } from '@/materials/materialsStoryData';

import PhotoPlaceholder from './PhotoPlaceholder';

const meta = {
	title: 'Components/PhotoPlaceholder',
	component: PhotoPlaceholder,
	argTypes: {
		name: {
			control: 'inline-radio',
			options: [undefined, 'online', 'creative', 'dusk', 'clay', 'butter', 'sage'],
		},
	},
};

export default meta;

export const Default = {
	args: {
		name: 'dusk',
		ratio: '16by10',
	},
};

export const Online = {
	args: {
		name: 'online',
		ratio: '1by1',
	},
};

export const WithPhoto = {
	args: {
		media: demoImage,
		name: 'dusk',
		ratio: '16by10',
	},
};
