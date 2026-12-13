// Storybook stories for HintPictures: a hint's own picture with two more from the anime's wiki, one at a time, with ‹ and
// › to browse them (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import HintPictures from './HintPictures';

const meta: Meta<typeof HintPictures> = {
	title: 'Dashboard/Pictionary/HintPictures',
	component: HintPictures,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		column: 6,
		docs: {
			description: {
				component: 'The pictures of one hint in Anime Pictionary, one at a time: its own picture first, and when the anime\'s wiki has more, ‹ and › to show another when one is not clear. The whole picture shows, in the middle, so no face is cut off.',
			},
		},
	},
	args: {
		items: [
			'/media/demo-photo.jpg',
			'/media/demo.png',
			'/media/demo-avatar.jpg',
		],
		alt: 'De muren rond de stad',
		size: 326,
	},
};

export default meta;

type Story = StoryObj<typeof HintPictures>;

export const Default: Story = {};
