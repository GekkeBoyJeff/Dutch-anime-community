import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { PICTIONARY_ANIME_HINTS_URL } from '@/lib/urls/buildPictionaryUrls';
import { ATTACK_ON_TITAN, PICTIONARY_ANIME, PICTIONARY_HINTS } from '@/modules/pictionary/pictionaryStoryData';
import type { Tables } from '@/types/database.types';

import AnimeHintsPage from './AnimeHintsPage';

// The MAL id of Spy x Family, the second best known anime of the stories.
const SPY_FAMILY_ID = 50265;

// The catalog file as `npm run pictionary` writes it: how many anime it holds, then the anime, the best known first.
const CATALOG_FILE = {
	total: PICTIONARY_ANIME.length,
	data: PICTIONARY_ANIME,
};

// The rows of pictionary_anime, as the page selects them: the series of the stack with their hints, Spy x Family with
// only its first.
const HINT_ROWS: Tables<'pictionary_anime'>[] = Object.entries(PICTIONARY_HINTS).map(([malId, hints]) => ({
	mal_id: Number(malId),
	hints_from: null,
	hints: Number(malId) === SPY_FAMILY_ID ? hints.slice(0, 1) : hints,
}));

const meta: Meta<typeof AnimeHintsPage> = {
	title: 'Dashboard/Pictionary/AnimeHintsPage',
	component: AnimeHintsPage,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: PICTIONARY_ANIME_HINTS_URL,
				query: {
					id: String(SPY_FAMILY_ID),
					groep: 'half-af',
				},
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

type Story = StoryObj<typeof AnimeHintsPage>;

export const Default: Story = {};

export const LongHint: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: PICTIONARY_ANIME_HINTS_URL,
				query: { id: String(ATTACK_ON_TITAN.mal_id) },
			},
		},
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				pathname: PICTIONARY_ANIME_HINTS_URL,
				query: { id: '1' },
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

export const NoEditAccess: Story = {
	parameters: {
		dashboard: 'member',
	},
};
