// Storybook stories for AnimeChooser: "Wat ga je tekenen?" with the stack of four series, card 1 of 4, the search, the
// kind, the season and the genres, and beside it "Zelf iets bedenken" and four drawings of today (Default). Typing
// searches the story's six anime, each with how many hints it has. Without `loaded` and `items` (in the controls) it
// shows the stack that is still shuffled, and with `isCatalogFailed` the anime that did not load.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINTS } from '@/modules/pictionary/components/HintFields/HintFields.stories';
import { TODAY_DRAWINGS } from '@/modules/pictionary/components/TodayDrawings/TodayDrawings.stories';
import { DEFAULT_ANIME_FILTERS } from '@/modules/pictionary/lib/animeFilters';

import AnimeChooser from './AnimeChooser';

const meta: Meta<typeof AnimeChooser> = {
	title: 'Dashboard/Pictionary/AnimeChooser',
	component: AnimeChooser,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The screen of Anime Pictionary where a player chooses what to draw: the stack to browse, or a search that turns the stack into the anime it found; above it the search, the kind, the season and the genres (on a phone the search and the filters behind two buttons), and beside the stack "Zelf iets bedenken", a round without a card, and the drawings of today\'s rounds.',
			},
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

type Story = StoryObj<typeof AnimeChooser>;

export const Default: Story = {};
