// Storybook stories for the Gallery block. Default shows it as a new block starts in the page editor (its startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Gallery from './Gallery';
import { galleryEditor } from './Gallery.editor';

const meta: Meta<typeof Gallery> = {
	title: 'ContentBlocks/Beeld/Gallery',
	component: Gallery,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Drawings of Amelia made by members, each on a soft colour with a line under it: three in a row from a tablet up, a row to swipe through on a phone. A Paper section on the Amelia page.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Gallery>;

export const Default: Story = {
	args: galleryEditor.startProps,
};
