// Storybook stories for PostPage: a news post "Van DAC" being written, with its photo, short description and text, and
// its settings beside it (Default); a news post with a partner who pays for it, live until far ahead (Partnership); a
// thank-you post with the figures, photos and staff of its con, one of whom is switched off (ThankYou); a post that
// does not exist (Missing); and the page when loading fails (Failed). Mock Service Worker answers the post, its paid
// partnership, the events, who wrote it, the staff of the con and the media library that "Kies een foto" opens.
// "Voorbeeld" opens the post in frames of /voorbeeld/, which Storybook does not serve.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_CHOICES } from '@/materials/dashboard/content/BlockEventField/BlockEventField.stories';
import { MEDIA } from '@/materials/dashboard/content/MediaPage/MediaPage.stories';
import { buildConAnswers } from '@/materials/dashboard/events/EventPage/EventPage.stories';
import { MONEY_PEOPLE } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';
import { CON_EVENT, CON_TODAY } from '@/materials/dashboard/start/ConDay/ConDay.stories';
import type { Tables } from '@/types/database.types';

import PostPage from './PostPage';

// A news post of DAC about the coming meetup in Utrecht, not published yet, as the posts table gives it. Its photo is a
// file Storybook serves.
export const NEWS_POST: Tables<'posts'> = {
	id: 7,
	kind: 'news',
	status: 'draft',
	title: 'In maart naar Utrecht',
	intro: 'Op 14 maart spelen we een middag anime-quiz en bordspellen bij Utrecht Centraal. Iedereen is welkom.',
	body: '<p>Neem je favoriete spel mee, of kom gewoon kijken.</p><h2>Hoe het werkt</h2><ul><li>We beginnen om 13:00.</li><li>Om 15:00 is de quiz.</li></ul>',
	photo_path: '/media/demo.png',
	photo_paths: [],
	event_id: 2,
	is_with_partner: false,
	partner_name: null,
	partner_line: null,
	partner_button: null,
	partner_url: null,
	partner_logo_path: null,
	show_figures: true,
	show_photos: true,
	show_thanks: true,
	figures: [],
	thanks_names: [],
	slug: null,
	published_at: null,
	published_by: null,
	created_by: 1,
	updated_at: '2026-12-10T14:02:00Z',
};

// A news post with a partner who pays for it, published, with their logo, line, button and link.
export const PARTNER_POST: Tables<'posts'> = {
	...NEWS_POST,
	id: 6,
	status: 'published',
	title: 'Samen naar de bios',
	event_id: null,
	is_with_partner: true,
	partner_name: 'Bioscoop Voorbeeld',
	partner_line: 'De bioscoop met de grootste anime-avonden van het land.',
	partner_button: 'Naar de bioscoop',
	partner_url: 'https://example.com',
	partner_logo_path: '/media/demo-logo-animecon.svg',
	slug: 'samen-naar-de-bios',
	published_at: '2026-12-01T09:00:00Z',
	published_by: 1,
	updated_at: '2026-12-01T09:00:00Z',
};

// The paid partnership of that post as the post_partnerships table gives it: the amount in cents and the last day, far
// ahead so it stays live.
export const PARTNERSHIP_ROW = {
	amount_cents: 15000,
	live_until: '2099-01-31',
};

// A thank-you post after the con of today, with what choosing the con copied into it: three figures, two photos and two
// of the three first names of its staff.
export const THANK_YOU_POST: Tables<'posts'> = {
	...NEWS_POST,
	id: 5,
	kind: 'thank_you',
	title: `Bedankt, ${CON_EVENT.event.name}!`,
	intro: 'Een dag stand, honderden kaarten en een DAC Meet vol nieuwe gezichten.',
	body: '<p>Wat een dag. Dank aan iedereen die langskwam.</p>',
	photo_path: '/media/dcc-2024-groep.webp',
	photo_paths: ['/media/dcc-2024-groep.webp', '/media/dac-stand.webp'],
	event_id: CON_EVENT.event.id,
	figures: [
		{
			value: '412',
			label: 'kaarten gescand',
		},
		{
			value: '96',
			label: 'voor het eerst bij de stand',
		},
		{
			value: '3',
			label: 'van de staff',
		},
	],
	thanks_names: ['Second', 'Third'],
};

// What every post asks beside the post itself: its paid partnership (none), the events it can be about, who wrote it,
// and the photos of Media for "Kies een foto".
const POST_ANSWERS = [
	http.get('*/rest/v1/events', () => HttpResponse.json(EVENT_CHOICES)),
	http.post('*/rest/v1/rpc/content_people', () => HttpResponse.json(MONEY_PEOPLE)),
	http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
];

const meta: Meta<typeof PostPage> = {
	title: 'Dashboard/Content/PostPage',
	component: PostPage,
	excludeStories: ['NEWS_POST', 'PARTNER_POST', 'PARTNERSHIP_ROW', 'THANK_YOU_POST'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/posts/post/',
				query: { id: '7' },
			},
		},
		msw: [
			http.get('*/rest/v1/posts', () => HttpResponse.json([NEWS_POST])),
			http.get('*/rest/v1/post_partnerships', () => HttpResponse.json([])),
			...POST_ANSWERS,
		],
		docs: {
			description: {
				component: 'The editor of one post: the post as it will be on the site, with its settings beside it (in a sheet on a phone). Every change is saved as you type, and "Publiceren" puts the post on the site.',
			},
			story: {
				inline: false,
				height: '56rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PostPage>;

export const Default: Story = {};

export const Partnership: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '6' },
			},
		},
		msw: [
			http.get('*/rest/v1/posts', () => HttpResponse.json([PARTNER_POST])),
			http.get('*/rest/v1/post_partnerships', () => HttpResponse.json([PARTNERSHIP_ROW])),
			...POST_ANSWERS,
		],
	},
};

// The staff of the con come from con_staff(), as the con's own pages ask them.
export const ThankYou: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '5' },
			},
		},
		msw: [
			http.get('*/rest/v1/posts', () => HttpResponse.json([THANK_YOU_POST])),
			http.get('*/rest/v1/post_partnerships', () => HttpResponse.json([])),
			...POST_ANSWERS,
			...buildConAnswers(CON_TODAY),
		],
	},
};

// The partnership and the events are asked beside the post, so they are answered too; otherwise the story would show
// the failed state.
export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: [
			http.get('*/rest/v1/posts', () => HttpResponse.json([])),
			http.get('*/rest/v1/post_partnerships', () => HttpResponse.json([])),
			...POST_ANSWERS,
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
