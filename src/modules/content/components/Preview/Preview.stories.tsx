// Storybook stories for Preview: the draft of a page in Home's menu bar and footer (Default), a draft post as the site's
// article (Post), and an id with nothing to show (Missing), which is also what a failed load shows. Mock Service Worker
// answers the version of the page or the post, and what every page holds for the frame. What the page editor sends through postMessage (its marks, a chosen or dragged block, ?blok) needs the editor
// around the frame, so no story shows it.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { DRAFT_BLOCKS, HOME_FOOTER, HOME_NAVIGATION } from '@/modules/content/components/BlockList/BlockList.stories';
import { NEWS_POST } from '@/modules/content/pages/PostPage/PostPage.stories';

import Preview from './Preview';

import './Preview.scss';

// What every live page holds for the frame (pages with its live version embedded): only Home, which every other page
// follows; the team for the faces a menu card may ask for (team_members(), none here); and the events for a card that
// shows the next one (none here). Asked together, so every story that draws a page or a post answers all of them.
const FRAME_ANSWERS = [
	http.get('*/rest/v1/pages', () => HttpResponse.json([
		{
			path: '/',
			active_menu_url: null,
			live_version: {
				navigation: HOME_NAVIGATION,
				footer: HOME_FOOTER,
			},
		},
	])),
	http.post('*/rest/v1/rpc/team_members', () => HttpResponse.json([])),
	http.get('*/rest/v1/events', () => HttpResponse.json([])),
	http.get('*/rest/v1/programme_items', () => HttpResponse.json([])),
	http.post('*/rest/v1/rpc/event_hosts', () => HttpResponse.json([])),
];

// The open version of the page "Over DAC" (page_versions, a list): a draft without a menu bar or footer of its own, so
// it follows Home's.
const PAGE_VERSION = {
	blocks: DRAFT_BLOCKS,
	status: 'draft',
	path: '/over-dac',
	navigation: null,
	footer: null,
	active_menu_url: null,
};

// The draft post of the post editor's stories as the posts table gives it with the site's columns and who made it
// (.maybeSingle(), so a list): without a photo, whose stored path would point at Storybook's made-up address, and
// without a partner or an event.
const DRAFT_POST = {
	...NEWS_POST,
	photo_path: null,
	event_id: null,
	post_partnerships: null,
	events: null,
};

const meta: Meta<typeof Preview> = {
	title: 'Site/Preview',
	component: Preview,
	parameters: {
		layout: 'fullscreen',
		// The preview draws the site's frame itself, with the page's own menu bar and footer or Home's.
		siteFrame: false,
		nextjs: {
			navigation: {
				pathname: '/voorbeeld/',
			},
		},
		docs: {
			description: {
				component: '"Voorbeeld", at /voorbeeld/?pagina= or ?post=: a page or a post as the site will show it before it is live, for the editors. In the page editor\'s frame it follows the blocks the editor sends while someone types, marks the chosen block and passes clicks, keys and drags back.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof Preview>;

// Storybook merges a story's query into its meta's, so each story names its own: ?pagina= and ?post= would both be there.
export const Default: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { pagina: '7' },
			},
		},
		msw: [
			http.get('*/rest/v1/page_versions', () => HttpResponse.json([PAGE_VERSION])),
			...FRAME_ANSWERS,
		],
	},
};

export const Post: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { post: String(NEWS_POST.id) },
			},
		},
		msw: [
			http.get('*/rest/v1/posts', () => HttpResponse.json([DRAFT_POST])),
			http.post('*/rest/v1/rpc/content_people', () => HttpResponse.json([
				{
					member_id: 1,
					name: 'Name Surname',
					avatar_url: null,
					is_editor: true,
				},
			])),
			...FRAME_ANSWERS,
		],
	},
};

export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { pagina: '99' },
			},
		},
		msw: [
			http.get('*/rest/v1/page_versions', () => HttpResponse.json([])),
			...FRAME_ANSWERS,
		],
	},
};
