import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import MediaGrid from './MediaGrid';
import { mediaGridEditor } from './MediaGrid.editor';

const meta: Meta<typeof MediaGrid> = {
	title: 'ContentBlocks/Kaarten/MediaGrid',
	component: MediaGrid,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof MediaGrid>;

export const Default: Story = {
	args: mediaGridEditor.startProps,
};
