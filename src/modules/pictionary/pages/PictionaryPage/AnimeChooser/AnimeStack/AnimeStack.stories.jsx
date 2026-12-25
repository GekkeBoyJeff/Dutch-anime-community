import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/modules/pictionary/pictionaryStoryData';

import AnimeStack from './AnimeStack';

const meta = {
	title: 'Dashboard/Pictionary/AnimeStack',
	component: AnimeStack,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
	args: {
		items: PICTIONARY_ANIME.slice(0, 4),
		canGoBack: false,
		onNext: fn(),
		onPrevious: fn(),
		onChoose: fn(),
	},
};

export default meta;

export const Default = {};
