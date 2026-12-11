// Storybook stories for PageBlocks: the live blocks of the page "Over DAC", a page header and a text with a photo, as
// the page editor's stories store them (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { LIVE_BLOCKS } from '@/materials/dashboard/content/BlockList/BlockList.stories';

import PageBlocks from './PageBlocks';

const meta: Meta<typeof PageBlocks> = {
	title: 'Site/PageBlocks',
	component: PageBlocks,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A page drawn from its stored blocks, as every page of the site and the editors\' preview draw it: each block becomes its content block, and the first one opens the page with its only `<h1>`.',
			},
		},
	},
	args: {
		items: LIVE_BLOCKS,
	},
};

export default meta;

type Story = StoryObj<typeof PageBlocks>;

export const Default: Story = {};
