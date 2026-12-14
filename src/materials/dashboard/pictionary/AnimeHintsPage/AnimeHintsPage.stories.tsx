// Storybook stories for AnimeHintsPage: the hints of Spy x Family, opened from the library's "Half af", with its first
// hint written and two rows that wait, so it needs two more before the stack deals it (Default); Attack on Titan, whose
// third hint was written before the six-word rule and must be shortened before it saves (LongHint); an address that
// names no anime of the library (Missing); the page when the anime do not load (Failed); and the page for a member who
// may not change "Apps" (NoEditAccess). Mock Service Worker answers the catalog file (Storybook does not serve
// public/apps/), the hints and their save.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { PICTIONARY_ANIME_HINTS_URL } from '@/lib/pictionary/buildPictionaryUrls';
import { ATTACK_ON_TITAN, PICTIONARY_ANIME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINTS } from '@/materials/dashboard/pictionary/HintFields/HintFields.stories';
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
			description: {
				component: 'Where someone at the stand writes the hints of one anime of Anime Pictionary, a full screen of its own that the library opens (?id=<MAL id>, with the library\'s choices after it for the way back). Beside the anime\'s cover, its place on AniList, its facts and how many hints it still needs before the stack deals it, it holds the hints as rows to fill in and order, and under them how the drawer sees them in a round. "Opslaan" saves them and goes back to the library as it was. Only whoever may change "Apps" writes hints.',
			},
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
