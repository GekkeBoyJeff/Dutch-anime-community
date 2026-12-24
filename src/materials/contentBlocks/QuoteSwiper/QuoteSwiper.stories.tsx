import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import QuoteSwiper from './QuoteSwiper';
import { quoteSwiperEditor } from './QuoteSwiper.editor';

const meta: Meta<typeof QuoteSwiper> = {
	title: 'ContentBlocks/Kaarten/QuoteSwiper',
	component: QuoteSwiper,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

type Story = StoryObj<typeof QuoteSwiper>;

export const Default: Story = {
	args: quoteSwiperEditor.startProps,
};
