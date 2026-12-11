// Storybook stories for AnimeChooser: "Wat ga je tekenen?" with the stack of four series, the search and the filters,
// and on a large screen the three steps of a round (Default). Typing searches the story's six anime. Without a catalog
// it shows CatalogLoading in the place of the stack (its own stories).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DEFAULT_ANIME_FILTERS } from '@/lib/pictionary/animeFilters';
import { PICTIONARY_ANIME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';

import AnimeChooser from './AnimeChooser';

const meta: Meta<typeof AnimeChooser> = {
	title: 'Dashboard/Pictionary/AnimeChooser',
	component: AnimeChooser,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The screen of Anime Pictionary where a player chooses what to draw: the stack to swipe through, or a search that turns the stack into results; above it the kind, season and genre (on a phone in a sheet), and on a large screen the three steps of a round.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
	args: {
		catalog: {
			data: PICTIONARY_ANIME,
		},
		items: PICTIONARY_ANIME.slice(0, 4),
		canGoBack: false,
		filters: DEFAULT_ANIME_FILTERS,
		pool: PICTIONARY_ANIME.slice(0, 4),
		roundSeconds: 60,
		onFiltersChange: fn(),
		onNext: fn(),
		onPrevious: fn(),
		onChoose: fn(),
		catalogLoading: {
			progress: 1,
			isFailed: false,
			onRetry: fn(),
		},
	},
};

export default meta;

type Story = StoryObj<typeof AnimeChooser>;

export const Default: Story = {};
