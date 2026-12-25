import { fn } from 'storybook/test';

import { ANIME_HINTS } from '@/modules/pictionary/pictionaryStoryData';

import HintRow from './HintRow';

const meta = {
	title: 'Dashboard/Pictionary/HintRow',
	component: HintRow,
	parameters: {
		fullScreenTool: true,
		column: 4,
	},
	args: {
		hint: null,
		number: 1,
		onOpen: fn(),
	},
};

export default meta;

export const Default = {};

export const Drawn = {
	args: {
		hint: ANIME_HINTS[1] ?? null,
		number: 2,
		tag: 'Je tekent',
	},
};
