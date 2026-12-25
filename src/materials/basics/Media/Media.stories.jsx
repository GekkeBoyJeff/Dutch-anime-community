import { demoImage, demoVideo } from '@/materials/materialsStoryData';

import Media from './Media';

const meta = {
	title: 'Basics/Media',
	component: Media,
};

export default meta;

export const Default = {
	args: {
		...demoImage,
		alt: 'Leden van DAC op de stand',
		ratio: '16by10',
		size: {
			default: 704,
			tablet: 1168,
			desktop: 1248,
		},
	},
};

export const Video = {
	args: {
		...demoVideo,
		poster: demoImage.src,
		ratio: '16by10',
	},
};

export const Plain = {
	args: {
		type: 'image',
		src: '/media/dac-logo.svg',
		alt: 'Logo van de Dutch Anime Community',
		variant: 'plain',
		size: 96,
		ratio: '1by1',
	},
};
