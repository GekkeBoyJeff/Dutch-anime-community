import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import Gallery from './Gallery';
import { galleryEditor } from './Gallery.editor';

const meta: Meta<typeof Gallery> = {
	title: 'ContentBlocks/Beeld/Gallery',
	component: Gallery,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof Gallery>;

export const Default: Story = {
	args: galleryEditor.startProps,
};
