import { LIVE_BLOCKS } from '@/modules/content/contentStoryData';

import PageBlocks from './PageBlocks';

const meta = {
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

export const Default = {};
