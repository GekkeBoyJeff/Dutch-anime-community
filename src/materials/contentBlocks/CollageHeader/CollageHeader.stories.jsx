import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import CollageHeader from './CollageHeader';
import { collageHeaderEditor } from './CollageHeader.editor';

const meta: Meta<typeof CollageHeader> = {
	title: 'ContentBlocks/Koppen/CollageHeader',
	component: CollageHeader,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof CollageHeader>;

export const Default: Story = {
	args: collageHeaderEditor.startProps,
};
