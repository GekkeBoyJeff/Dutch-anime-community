// Storybook stories for AnimeFilterSheet: the filters of the stack on a phone, open, starting from "Series" without a season
// or genre, with the button that counts the anime left (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PICTIONARY_ANIME } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';
import { DEFAULT_ANIME_FILTERS } from '@/modules/pictionary/lib/animeFilters';

import AnimeFilterSheet from './AnimeFilterSheet';

const meta: Meta<typeof AnimeFilterSheet> = {
	title: 'Dashboard/Pictionary/AnimeFilterSheet',
	component: AnimeFilterSheet,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The filters of the stack of Anime Pictionary on a phone, in a sheet: the kind, a season and any number of genres. The button counts the anime that are left, and only applies the choice when pressed.',
			},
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
