import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { demoImage, demoVideo } from '@/materials/basics/Media/Media.stories';

import Swiper from './Swiper';

const meta: Meta<typeof Swiper> = {
	title: 'Components/Swiper',
	component: Swiper,
	parameters: {
		docs: {
			description: {
				component:
					'A row of slides you swipe, drag or step through with buttons, with an optional caption per slide. A video slide opens in a VideoLightbox.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Swiper>;

export const Default: Story = {
	args: {
		ratio: '16by9',
		rounded: 'm',
		hasCounter: true,
		isLooping: false,
		items: [
			{
				imageUrl: demoImage.src,
				alt: 'Slide een',
				title: 'Eerste slide',
				text: 'Een korte ondertitel.',
			},
			{
				imageUrl: demoImage.src,
				alt: 'Slide twee',
				title: 'Tweede slide',
				text: 'Nog een ondertitel.',
			},
			{
				imageUrl: demoImage.src,
				alt: 'Slide drie',
				title: 'Derde slide',
			},
		],
	},
};

export const Linked: Story = {
	...Default,
	args: {
		...Default.args,
		items: [
			{
				imageUrl: demoImage.src,
				alt: 'Slide een',
				title: 'Naar de homepage',
				url: '/',
			},
			{
				imageUrl: demoImage.src,
				alt: 'Slide twee',
				title: 'Naar de blog',
				url: '/blog',
			},
		],
	},
};

export const WithVideoSlide: Story = {
	...Default,
	args: {
		...Default.args,
		items: [
			{
				imageUrl: demoImage.src,
				alt: 'Slide een',
				title: 'Afbeelding',
			},
			{
				imageUrl: demoImage.src,
				alt: 'Videoposter',
				title: 'Bekijk de video',
				videoSrc: demoVideo.src,
			},
		],
	},
};
