import { fn } from 'storybook/test';

import { DEFAULT_ANIME_FILTERS } from '@/modules/pictionary/lib/animeFilters';
import { PICTIONARY_ANIME, PICTIONARY_HINTS, TODAY_DRAWINGS } from '@/modules/pictionary/pictionaryStoryData';

import AnimeChooser from './AnimeChooser';

const meta = {
	title: 'Dashboard/Pictionary/AnimeChooser',
	component: AnimeChooser,
	parameters: {
		fullScreenTool: true,
		docs: {
			story: {
				inline: false,
				height: '52rem',
			},
		},
	},
	args: {
		loaded: {
			catalog: {
				data: PICTIONARY_ANIME,
			},
			hintList: {
				hints: PICTIONARY_HINTS,
				aliases: {},
			},
		},
		animeById: new Map(PICTIONARY_ANIME.map((anime) => [anime.mal_id, anime])),
		items: PICTIONARY_ANIME.slice(0, 4),
		canGoBack: false,
		cardNumber: 1,
		cardCount: 4,
		filters: DEFAULT_ANIME_FILTERS,
		pool: PICTIONARY_ANIME.slice(0, 4),
		todayDrawings: TODAY_DRAWINGS,
		isCatalogFailed: false,
		onFiltersChange: fn(),
		onNext: fn(),
		onPrevious: fn(),
		onChoose: fn(),
		onOwnIdea: fn(),
		onCatalogRetry: fn(),
	},
};

export default meta;

export const Default = {};

export const Empty = {
	args: {
		items: [],
		cardCount: 0,
		pool: [],
	},
};

export const Failed = {
	args: {
		loaded: null,
		items: [],
		cardCount: 0,
		pool: [],
		isCatalogFailed: true,
	},
};
