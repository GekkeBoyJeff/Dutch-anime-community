import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Viewfinder from './Viewfinder';

const meta: Meta<typeof Viewfinder> = {
	title: 'Dashboard/Viewfinder',
	component: Viewfinder,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		docs: {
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

export const CameraOff: Story = {
	args: {
		icon: 'camera',
	},
};
