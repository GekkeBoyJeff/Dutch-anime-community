import { fn } from 'storybook/test';

import { demoImage, demoVideo } from '@/materials/materialsStoryData';

import VideoLightbox from './VideoLightbox';

const meta = {
	title: 'Components/VideoLightbox',
	component: VideoLightbox,
	args: {
		onOpenChange: fn(),
	},
	parameters: {
		layout: 'fullscreen',
		docs: {
			// An open lightbox covers the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 520,
			},
		},
	},
};

export default meta;

export const Default = {
	args: {
		open: true,
		src: demoVideo.src,
		poster: demoImage.src,
		title: 'Voorbeeldvideo',
	},
};
