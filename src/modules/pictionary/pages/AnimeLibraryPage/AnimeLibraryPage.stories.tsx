// Storybook stories for AnimeLibraryPage: the library of seventeen anime for a member who may change "Apps", on "Nog
// zonder hints" with ten anime as posters, with One Piece and two others half done and the four series of the stack in
// the other groups, Attack on Titan first because one of its hints is too long (Default); the same anime as a list, as
// the address ?weergave=lijst chooses (List); and the page when the anime do not load (Failed). Mock Service Worker
// answers the catalog file (Storybook does not serve public/apps/), the hints and their save.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { PICTIONARY_LIBRARY_URL } from '@/lib/urls/buildPictionaryUrls';
import { ONE_PIECE, PICTIONARY_ANIME } from '@/modules/pictionary/components/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINTS } from '@/modules/pictionary/components/HintFields/HintFields.stories';
import type { CatalogAnime } from '@/modules/pictionary/data/animeCatalog';
import type { AnimeHint } from '@/modules/pictionary/data/animeHints';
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
			description: {
				component: 'The library of Anime Pictionary, a full screen of its own that the game\'s bar links to: the anime the stack may deal, with how far their own hints are, in three groups (without hints, half done, in the stack), to search, order and see as posters or as a list. Whoever may change "Apps" opens an anime in it to write its hints. The choices stand in the address (?groep=…&volgorde=…&weergave=…&zoek=…), and the "Publieksscherm" stays connected meanwhile.',
			},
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
