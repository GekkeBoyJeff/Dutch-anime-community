// Storybook stories for the QuoteSwiper block. Default shows it as a new block starts in the page editor (its
// startProps).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteSwiper from './QuoteSwiper';
import { quoteSwiperEditor } from './QuoteSwiper.editor';

const meta: Meta<typeof QuoteSwiper> = {
	title: 'ContentBlocks/Kaarten/QuoteSwiper',
	component: QuoteSwiper,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'Quotes in large cards that you swipe through one at a time, the next one peeking in, with the letters of the name instead of a face, and a note under them that asks for your own story.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof QuoteSwiper>;

export const Default: Story = {
	args: quoteSwiperEditor.startProps,
};
