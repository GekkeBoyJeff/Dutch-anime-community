// Storybook stories for the CollageHeader block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CollageHeader from './CollageHeader';
import { collageHeaderEditor } from './CollageHeader.editor';

const meta: Meta<typeof CollageHeader> = {
	title: 'ContentBlocks/Koppen/CollageHeader',
	component: CollageHeader,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The head of Over DAC, the only centred head on the site: the words in the middle, photos of the community floating around them and Amelia peeking up from the bottom edge. No numbers. A phone shows three photos in a row above the words; the motion stops for visitors who ask for less of it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof CollageHeader>;

export const Default: Story = {
	args: collageHeaderEditor.startProps,
};
