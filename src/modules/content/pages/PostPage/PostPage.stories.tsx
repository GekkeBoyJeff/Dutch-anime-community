// Storybook stories for PostPage: a news post "Van DAC" being written, with its photo, short description and text, and
// its settings beside it (Default); a news post with a partner who pays for it, live until far ahead (Partnership); a
// thank-you post with the figures, photos and staff of its con, one of whom is switched off (ThankYou); a post that
// does not exist (Missing); and the page when loading fails (Failed). Mock Service Worker answers the post, its paid
// partnership, the events, who wrote it, the staff of the con, the media library that "Kies een foto" opens and the
// members that "Iemand toevoegen" finds.
// "Voorbeeld" opens the post in frames of /voorbeeld/, which Storybook does not serve.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { EVENT_CHOICES } from '@/modules/content/components/BlockEventField/BlockEventField.stories';
import { NEWS_POST, PARTNER_POST, PARTNERSHIP_ROW, THANK_YOU_POST } from '@/modules/content/contentStoryData';
import { MEDIA } from '@/modules/content/pages/MediaPage/MediaPage.stories';
import { CON_EVENT, CON_TODAY } from '@/modules/events/eventsStoryData';
import { buildConAnswers } from '@/modules/events/pages/EventPage/EventPage.stories';
import { MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';

import PostPage from './PostPage';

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
			http.post('*/rest/v1/rpc/search_thanks_members', () => HttpResponse.json([
				{
					member_id: 6,
					name: 'Sixth Member',
					handle: 'sixthmember',
				},
			])),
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
