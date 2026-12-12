// Storybook stories for Viewfinder: the live picture with its corner frame and the line under it, in the room a camera
// screen gives it (Default). Storybook has no camera, so the picture stays empty.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Viewfinder from './Viewfinder';

const meta: Meta<typeof Viewfinder> = {
	title: 'Dashboard/Viewfinder',
	component: Viewfinder,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'What a camera shows while it looks: the live picture, a frame of four corners to hold something in, and the line that says what to do. It grows into the room its screen gives it.',
			},
			story: {
				inline: false,
				height: '36rem',
			},
		},
	},
	args: {
		videoRef: { current: null },
		hint: 'Leg de bon plat en houd hem in het kader',
	},
};

export default meta;

type Story = StoryObj<typeof Viewfinder>;

export const Default: Story = {};
