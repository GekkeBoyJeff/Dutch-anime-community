import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { PICTIONARY_URL } from '@/lib/urls/buildPictionaryUrls';
import { PICTIONARY_ANIME, PICTIONARY_HINTS } from '@/modules/pictionary/pictionaryStoryData';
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

const meta: Meta<typeof PictionaryPage> = {
	title: 'Dashboard/Pictionary/PictionaryPage',
	component: PictionaryPage,
	parameters: {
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
		],
		docs: {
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
