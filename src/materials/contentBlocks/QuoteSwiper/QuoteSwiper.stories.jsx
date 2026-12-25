import QuoteSwiper from './QuoteSwiper';
import { quoteSwiperEditor } from './QuoteSwiper.editor';

const meta = {
	title: 'ContentBlocks/Kaarten/QuoteSwiper',
	component: QuoteSwiper,
	parameters: {
		layout: 'fullscreen',
	},
};

export default meta;

export const Default = {
	args: quoteSwiperEditor.startProps,
};
