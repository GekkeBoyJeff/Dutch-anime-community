import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DEFAULT_ANIME_FILTERS } from '@/modules/pictionary/lib/animeFilters';
import { PICTIONARY_ANIME } from '@/modules/pictionary/pictionaryStoryData';

import AnimeFilterSheet from './AnimeFilterSheet';

const meta: Meta<typeof AnimeFilterSheet> = {
	title: 'Dashboard/Pictionary/AnimeFilterSheet',
	component: AnimeFilterSheet,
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
		open: true,
		filters: DEFAULT_ANIME_FILTERS,
		pool: PICTIONARY_ANIME.slice(0, 4),
		seasons: [
			{
				year: 2023,
				season: 'FALL',
			},
			{
				year: 2022,
				season: 'SPRING',
			},
			{
				year: 2014,
				season: 'SPRING',
			},
			{
				year: 2013,
				season: 'SPRING',
			},
		],
		genres: [
			'Drama',
			'Action',
			'Comedy',
			'Fantasy',
			'Adventure',
			'Mystery',
			'Slice of Life',
			'Sports',
		],
		onFiltersChange: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof AnimeFilterSheet>;

export const Default: Story = {};
