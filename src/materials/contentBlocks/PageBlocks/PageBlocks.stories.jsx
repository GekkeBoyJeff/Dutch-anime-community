import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LIVE_BLOCKS } from '@/modules/content/contentStoryData';

import PageBlocks from './PageBlocks';

const meta: Meta<typeof PageBlocks> = {
	title: 'Site/PageBlocks',
	component: PageBlocks,
	parameters: {
		layout: 'fullscreen',
	},
	args: {
		items: LIVE_BLOCKS,
	},
};

export default meta;

type Story = StoryObj<typeof PageBlocks>;

export const Default: Story = {};
