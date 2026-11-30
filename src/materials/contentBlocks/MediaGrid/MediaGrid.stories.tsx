// Storybook stories for the MediaGrid block. Default shows it as a new block starts in the page editor (its
// startProps); notes under the photos are tried in the controls.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MediaGrid from './MediaGrid';
import { mediaGridEditor } from './MediaGrid.editor';

const meta: Meta<typeof MediaGrid> = {
	title: 'ContentBlocks/Kaarten/MediaGrid',
	component: MediaGrid,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A head above photos with a title and a sentence under each: four in a row on a desktop, two by two on a tablet, a row to swipe through on a phone. Notes under the photos when it has them.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MediaGrid>;

export const Default: Story = {
	args: mediaGridEditor.startProps,
};
