// Storybook stories for the QuoteWall block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteWall from './QuoteWall';
import { quoteWallEditor } from './QuoteWall.editor';

const meta: Meta<typeof QuoteWall> = {
	title: 'ContentBlocks/Beeld/QuoteWall',
	component: QuoteWall,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Members in their own words: a wall of quote cards in stacks (three on a desktop, two on a tablet, one on a phone) with one large quote, photos and an invite to share your own story. Each part says in which column it stands on each screen, so every screen has its own choice and order.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof QuoteWall>;

export const Default: Story = {
	args: quoteWallEditor.startProps,
};
