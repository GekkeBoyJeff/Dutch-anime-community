import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { mediaTextEditor } from '@/materials/contentBlocks/MediaText/MediaText.editor';

import BlockIcon from './BlockIcon';

const meta: Meta<typeof BlockIcon> = {
	title: 'Dashboard/Content/BlockIcon',
	component: BlockIcon,
	args: {
		definition: mediaTextEditor,
	},
};

export default meta;

type Story = StoryObj<typeof BlockIcon>;

export const Default: Story = {};

export const PageItself: Story = {
	args: {
		definition: undefined,
		icon: 'settings',
	},
};
