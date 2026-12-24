import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage, demoVideo } from '@/materials/materialsStoryData';

import VideoLightbox from './VideoLightbox';

const meta: Meta<typeof VideoLightbox> = {
	title: 'Components/VideoLightbox',
	component: VideoLightbox,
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

type Story = StoryObj<typeof VideoLightbox>;

export const Default: Story = {
	args: {
		open: true,
		src: demoVideo.src,
		poster: demoImage.src,
		title: 'Voorbeeldvideo',
	},
};
