// Storybook stories for PictionaryPage: "Anime Pictionary" with the stack of four series that have three hand-written
// hints, "Vandaag getekend" with the rounds this browser kept today, the library and the settings, with Story Con to
// choose for the stamp (Default); the same catalog before any anime has hints, so the chooser says "Geen anime met deze
// filters", the only empty state the page has (Empty); and the page when the anime do not load (Failed). Mock Service
// Worker answers the catalog file (Storybook does not serve public/apps/), the hints, the events, and the outside
// service a round asks: AniList for the anime's description.
// What the game loaded stays in the story's own query cache, but it keeps some things as it does at the stand: the
// round in the tab (sessionStorage), the hints, the descriptions and the settings on the device (localStorage:
// dac-pictionary:hints, :descriptions, :settings), and today's rounds (IndexedDB). So on the canvas a round chosen in
// one story comes back in the next; on the Docs page every story runs in a frame of its own and shows its own state.
// The order of the stack is drawn at random on every load.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { PICTIONARY_URL } from '@/lib/pictionary/buildPictionaryUrls';
import { PICTIONARY_ANIME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import { PICTIONARY_HINTS } from '@/materials/dashboard/pictionary/HintEditor/HintEditor.stories';
import { ANIME_DESCRIPTION } from '@/materials/dashboard/pictionary/RoundIntro/RoundIntro.stories';
import type { Tables } from '@/types/database.types';

import PictionaryPage from './PictionaryPage';

// The catalog file as `npm run pictionary` writes it: how many anime it holds, then the anime, the best known first.
const CATALOG_FILE = {
	total: PICTIONARY_ANIME.length,
	data: PICTIONARY_ANIME,
};

// The rows of pictionary_anime, as the page selects them: the four series of the stack with their hints.
const HINT_ROWS: Tables<'pictionary_anime'>[] = Object.entries(PICTIONARY_HINTS).map(([malId, hints]) => ({
	mal_id: Number(malId),
	hints_from: null,
	hints,
}));

// The events as the events table gives them: one con far ahead, which the settings offer for the stamp.
const EVENT_ROWS: Tables<'events'>[] = [
	{
		id: 7,
		name: 'Story Con',
		slug: 'story-con',
		kind: 'con',
		status: 'published',
		starts_at: '2099-03-07T10:00:00+01:00',
		ends_at: '2099-03-08T17:00:00+01:00',
		is_weekly: false,
		place: 'Utrecht',
		photo_path: null,
		short_description: null,
		description: null,
		signup_limit: null,
		has_waitlist: false,
		contribution: null,
		contribution_cents: null,
		age_note: null,
		bring_along: null,
		created_at: '2098-12-01T12:00:00Z',
		created_by: 1,
	},
];

// AniList's answer for the anime chosen for a round: its description, ended with a source note the page leaves out.
const ANILIST_ANSWER = {
	data: {
		Media: {
			description: `${ANIME_DESCRIPTION}<br><br>(Source: Storybook)`,
		},
	},
};

const meta: Meta<typeof PictionaryPage> = {
	title: 'Dashboard/Pictionary/PictionaryPage',
	component: PictionaryPage,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: PICTIONARY_URL,
			},
		},
		msw: [
			http.get('*/apps/pictionary/anime-catalog.json', () => HttpResponse.json(CATALOG_FILE)),
			http.get('*/rest/v1/pictionary_anime', () => HttpResponse.json(HINT_ROWS)),
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_ROWS)),
			http.post('https://graphql.anilist.co', () => HttpResponse.json(ANILIST_ANSWER)),
		],
		docs: {
			description: {
				component: '"Anime Pictionary", a full-screen tool for the stand: a player picks an anime from a stack or a search, draws one of its three hints on paper or on this screen, and the audience guesses which anime it is. It keeps its settings and the hints on the device and the round in the tab, and saves the hints written in the library.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PictionaryPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/apps/pictionary/anime-catalog.json', () => HttpResponse.json(CATALOG_FILE)),
			http.get('*/rest/v1/pictionary_anime', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
		],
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
