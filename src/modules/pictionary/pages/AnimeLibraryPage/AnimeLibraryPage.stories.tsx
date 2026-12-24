import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { PICTIONARY_LIBRARY_URL } from '@/lib/urls/buildPictionaryUrls';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
import { ONE_PIECE, PICTIONARY_ANIME, PICTIONARY_HINTS } from '@/modules/pictionary/pictionaryStoryData';
import type { Tables } from '@/types/database.types';

import AnimeLibraryPage from './AnimeLibraryPage';

// The titles of the anime after the six of the other stories, the best known first.
const MORE_TITLES = [
	'Chainsaw Man',
	'Oshi no Ko',
	'Blue Lock',
	'Bocchi the Rock!',
	'Dandadan',
	'Kaiju No. 8',
	'Solo Leveling',
	'Mashle',
	'Zom 100',
	'Wind Breaker',
	'Undead Unluck',
];

// Those anime as the catalog file holds them: series that aired, with a cover Storybook serves, so the stack may deal
// them and no cover is asked from AniList.
const MORE_ANIME: CatalogAnime[] = MORE_TITLES.map((title, index) => ({
	mal_id: 90001 + index,
	title,
	title_english: null,
	synonyms: [],
	type: 'TV',
	episodes: 12,
	status: 'FINISHED',
	year: 2022,
	season: 'FALL',
	picture: '/media/demo.png',
	color: null,
	genres: ['Action'],
	popularity: 500000 - (index * 10000),
	prequel: null,
}));

// The catalog file as `npm run pictionary` writes it: how many anime it holds, then the anime, the best known first.
const CATALOG_FILE = {
	total: PICTIONARY_ANIME.length + MORE_ANIME.length,
	data: [
		...PICTIONARY_ANIME,
		...MORE_ANIME,
	],
};

// The hand-written hints by MAL id: the four series of the stack with all three, and three anime half done: One Piece
// and Chainsaw Man with one, Oshi no Ko with two.
const LIBRARY_HINTS: Record<string, AnimeHint[]> = {
	...PICTIONARY_HINTS,
	[ONE_PIECE.mal_id]: [
		{
			kind: 'object',
			text: 'Een strohoed',
		},
	],
	90001: [
		{
			kind: 'character',
			text: 'Een man met een kettingzaag',
		},
	],
	90002: [
		{
			kind: 'place',
			text: 'Een podium vol lichtjes',
		},
		{
			kind: 'object',
			text: 'Een ster in een oog',
		},
	],
};

// The rows of pictionary_anime, as the page selects them.
const HINT_ROWS: Tables<'pictionary_anime'>[] = Object.entries(LIBRARY_HINTS).map(([malId, hints]) => ({
	mal_id: Number(malId),
	hints_from: null,
	hints,
}));

const meta: Meta<typeof AnimeLibraryPage> = {
	title: 'Dashboard/Pictionary/AnimeLibraryPage',
	component: AnimeLibraryPage,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: PICTIONARY_LIBRARY_URL,
			},
		},
		msw: [
			http.get('*/apps/pictionary/anime-catalog.json', () => HttpResponse.json(CATALOG_FILE)),
			http.get('*/rest/v1/pictionary_anime', () => HttpResponse.json(HINT_ROWS)),
			http.post('*/rest/v1/pictionary_anime', () => new HttpResponse(null, { status: 201 })),
		],
		docs: {
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof AnimeLibraryPage>;

export const Default: Story = {};

export const List: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: PICTIONARY_LIBRARY_URL,
				query: { weergave: 'lijst' },
			},
		},
	},
};

export const Failed: Story = {
	parameters: {
		// The catalog file is asked from Storybook's own address, which the refusal of unanswered requests does not
		// cover, so it is answered as missing; every request to the database is refused.
		msw: [
			http.get('*/apps/pictionary/anime-catalog.json', () => new HttpResponse(null, { status: 404 })),
		],
	},
};
