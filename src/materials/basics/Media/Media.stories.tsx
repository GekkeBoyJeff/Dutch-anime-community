import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage, demoVideo } from '@/materials/materialsStoryData';

import Media from './Media';

const meta: Meta<typeof Media> = {
	title: 'Basics/Media',
	component: Media,
	parameters: {
		docs: {
			description: {
				component:
					'A figure with one picture or one video, in a frame of the shape you give it (`ratio`, such as `16by10`, or one per screen width), or with `variant: \'plain\'` a picture at its own size without a frame, for a logo or an illustration. `size` is the largest width it takes per screen width: the built site then shows a file cropped to that size and ratio (top centre unless `crop` says otherwise). A video shows its poster until it plays: with `autoplay` it starts by itself, muted and looping, otherwise it waits for the play button.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Media>;

export const Default: Story = {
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

export const Video: Story = {
	args: {
		...demoVideo,
		poster: demoImage.src,
		ratio: '16by10',
	},
};

export const Plain: Story = {
	args: {
		type: 'image',
		src: '/media/dac-logo.svg',
		alt: 'Logo van de Dutch Anime Community',
		variant: 'plain',
		size: 96,
		ratio: '1by1',
	},
};
