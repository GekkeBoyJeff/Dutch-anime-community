// Storybook stories for PictionaryPage: "Anime Pictionary" with the stack of four series that have hand-picked hints,
// the library and the settings, with Story Con to choose for the stamp (Default); the same catalog before any anime
// has a hint with a picture, so the chooser says "Geen anime met deze filters", the only empty state the page has
// (Empty); and the page when the anime do not load (Failed). Mock Service Worker answers the two catalog files
// (Storybook does not serve public/apps/), the hints, the events, and the two outside services a round asks: AniList
// for the anime's description and the anime's Fandom wiki for pictures.
// The game keeps what it loaded as it does at the stand: the catalog files and the wiki's searches for as long as the
// browser tab is open, the round in the tab (sessionStorage), and the hints, the descriptions and the settings on the
// device (localStorage: dac-pictionary:hints, :descriptions, :settings). So on the canvas, Failed after Default shows
// the stack, and a round chosen in one story comes back in the next; on the Docs page every story runs in a frame of
// its own and shows its own state. The order of the stack is drawn at random on every load.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { PICTIONARY_URL } from '@/lib/pictionary/buildPictionaryUrls';
import { ATTACK_ON_TITAN, PICTIONARY_ANIME } from '@/materials/dashboard/pictionary/AnimeStack/AnimeStack.stories';
import {
	FANDOM_WIKI_SEARCH,
	PICTIONARY_HINT_ENTRIES,
	STORY_CHARACTERS_FILE,
	STORY_WIKI,
	WIKI_SEARCH_ANSWER,
} from '@/materials/dashboard/pictionary/HintEditor/HintEditor.stories';
import { ANIME_DESCRIPTION } from '@/materials/dashboard/pictionary/RoundIntro/RoundIntro.stories';
import type { Tables } from '@/types/database.types';

import PictionaryPage from './PictionaryPage';

// The catalog file as `npm run pictionary` writes it: how many anime it holds (the page counts its progress against
// it), then the anime, the best known first.
const CATALOG_FILE = {
	total: PICTIONARY_ANIME.length,
	data: PICTIONARY_ANIME,
};

// The rows of pictionary_anime, as the page selects them: the four series of the stack with their hints, and Attack on
// Titan's wiki.
const HINT_ROWS: Tables<'pictionary_anime'>[] = Object.entries(PICTIONARY_HINT_ENTRIES).map(([malId, hints]) => ({
	mal_id: Number(malId),
	wiki: Number(malId) === ATTACK_ON_TITAN.mal_id ? STORY_WIKI : null,
	hints_from: null,
	hints,
}));

// The events as the events table gives them (every column): one con far ahead, which the settings offer for the stamp.
// Its staff, days and blocks are asked for its counts; the story answers them empty.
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
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: PICTIONARY_URL,
			},
		},
		msw: [
			http.get('*/apps/pictionary/anime-catalog.json', () => HttpResponse.json(CATALOG_FILE)),
			http.get('*/apps/pictionary/anime-characters.json', () => HttpResponse.json(STORY_CHARACTERS_FILE)),
			http.get('*/rest/v1/pictionary_anime', () => HttpResponse.json(HINT_ROWS)),
			http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_ROWS)),
			http.get('*/rest/v1/signups', () => HttpResponse.json([])),
			http.get('*/rest/v1/staff', () => HttpResponse.json([])),
			http.get('*/rest/v1/conventions', () => HttpResponse.json([])),
			http.get('*/rest/v1/blocks', () => HttpResponse.json([])),
			http.post('https://graphql.anilist.co', () => HttpResponse.json(ANILIST_ANSWER)),
			http.get(FANDOM_WIKI_SEARCH, () => HttpResponse.json(WIKI_SEARCH_ANSWER)),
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
			http.get('*/apps/pictionary/anime-characters.json', () => HttpResponse.json(STORY_CHARACTERS_FILE)),
			http.get('*/rest/v1/pictionary_anime', () => HttpResponse.json([])),
			http.get('*/rest/v1/events', () => HttpResponse.json([])),
			http.get('*/rest/v1/signups', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		// The catalog files are asked from Storybook's own address, which the refusal of unanswered requests does not
		// cover, so they are answered as missing; every request to the database is refused.
		msw: [
			http.get('*/apps/pictionary/anime-catalog.json', () => new HttpResponse(null, { status: 404 })),
			http.get('*/apps/pictionary/anime-characters.json', () => new HttpResponse(null, { status: 404 })),
		],
	},
};
