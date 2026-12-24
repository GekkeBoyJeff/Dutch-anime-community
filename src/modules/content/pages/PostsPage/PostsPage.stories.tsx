import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { NEWS_POST, PARTNER_POST, PARTNERSHIP_ROW, THANK_YOU_POST } from '@/modules/content/contentStoryData';

import PostsPage from './PostsPage';

// The posts of the post editor's stories, newest change first, as the posts table gives them with their paid
// partnership (one object, or null): the draft, the partnership, the thank-you post once it was published, and a post
// with a partner that went offline.
const POSTS = [
	{
		...NEWS_POST,
		post_partnerships: null,
	},
	{
		...PARTNER_POST,
		post_partnerships: {
			live_until: PARTNERSHIP_ROW.live_until,
		},
	},
	{
		...THANK_YOU_POST,
		status: 'published',
		updated_at: '2026-11-25T19:30:00Z',
		published_at: '2026-11-25T19:30:00Z',
		post_partnerships: null,
	},
	{
		...PARTNER_POST,
		id: 4,
		status: 'ended',
		title: 'Zomerquiz op Discord',
		updated_at: '2026-08-31T22:00:00Z',
		published_at: '2026-07-01T12:00:00Z',
		post_partnerships: null,
	},
];

const meta: Meta<typeof PostsPage> = {
	title: 'Dashboard/Content/PostsPage',
	component: PostsPage,
	parameters: {
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/posts/',
			},
		},
		msw: [
			http.get('*/rest/v1/posts', () => HttpResponse.json(POSTS)),
		],
		docs: {
			story: {
				inline: false,
				height: '32rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PostsPage>;

export const Default: Story = {};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/posts', () => HttpResponse.json([])),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
