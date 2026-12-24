import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME, YOUR_NAME } from '@/modules/pictionary/pictionaryStoryData';

import AnimeResults from './AnimeResults';

const meta: Meta<typeof AnimeResults> = {
	title: 'Dashboard/Pictionary/AnimeResults',
	component: AnimeResults,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		text: 'a',
		items: PICTIONARY_ANIME.slice(0, 5).map((anime, index) => ({
			anime,
			hintCount: index < 3 ? 3 : 0,
		})),
		otherKindAnime: null,
		typeBucket: 'series',
		catalogCount: 19214,
		isSearching: false,
		onChoose: fn(),
		onKindChange: fn(),
		onClear: fn(),
		onOwnIdea: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeResults>;

export const Default: Story = {};

export const OtherKind: Story = {
	args: {
		text: 'your name',
		items: [],
		otherKindAnime: YOUR_NAME,
	},
};
