// Storybook stories for StartupImage: the picture of one size of iPhone, at its size in CSS pixels.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StartupImage from './StartupImage';

const meta: Meta<typeof StartupImage> = {
	title: 'Dashboard/StartupImage',
	component: StartupImage,
	parameters: {
		layout: 'centered',
		docs: { description: { component: 'What an iPhone shows the moment the installed app opens: the first picture of the splash screen. The build draws one for every size of iPhone.' } },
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
