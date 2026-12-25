import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import MediaTile from './MediaTile';

const meta: Meta<typeof MediaTile> = {
	title: 'Dashboard/Content/MediaTile',
	component: MediaTile,
	parameters: {
		column: 3,
	},
	args: {
		media: { src: '/media/spelletjesmiddag.webp' },
		name: 'spelletjesmiddag.webp',
		onClick: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MediaTile>;

export const Default: Story = {
	args: {
		sub: 'Animecon · 4 dec, 14:02',
	},
};

export const Chosen: Story = {
	args: {
		isChosen: true,
	},
};
