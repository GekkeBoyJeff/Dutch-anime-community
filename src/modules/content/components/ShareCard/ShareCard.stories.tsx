import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ShareCard from './ShareCard';

const meta: Meta<typeof ShareCard> = {
	title: 'Components/ShareCard',
	component: ShareCard,
	parameters: {
		layout: 'centered',
	},
	args: {
		logoUrl: '/media/dac-logo-cutout.svg',
		mascotUrl: '/media/amelia-zwaait-640.webp',
	},
};

export default meta;

type Story = StoryObj<typeof ShareCard>;

export const Default: Story = {
	args: {
		titleLines: ['Samen naar', 'Dutch Comic', 'Con winter'],
		titleSize: 87,
		label: 'Con',
	},
};

export const Page: Story = {
	args: {
		titleLines: ['Over DAC'],
		titleSize: 150,
	},
};
