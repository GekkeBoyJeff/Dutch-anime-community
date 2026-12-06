import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage, demoVideo } from '@/materials/basics/Media/Media.stories';

import VideoLightbox from './VideoLightbox';

const meta: Meta<typeof VideoLightbox> = {
	title: 'Components/VideoLightbox',
	component: VideoLightbox,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component:
					'A full-screen overlay that plays one video file, with its controls at once. A poster shows behind the video until its first frame is there.',
			},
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
