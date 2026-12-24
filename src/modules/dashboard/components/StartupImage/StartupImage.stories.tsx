import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StartupImage from './StartupImage';

const meta: Meta<typeof StartupImage> = {
	title: 'Dashboard/StartupImage',
	component: StartupImage,
	parameters: {
		layout: 'centered',
	},
	args: {
		width: 390,
		height: 844,
		mascotUrl: '/media/amelia-knuffel-640.webp',
		logoUrl: '/media/dac-logo-cutout.svg',
	},
};

export default meta;

type Story = StoryObj<typeof StartupImage>;

export const Default: Story = {};
