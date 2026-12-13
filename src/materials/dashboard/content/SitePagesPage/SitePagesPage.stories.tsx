// Storybook stories for SitePagesPage: "Inhoud › Pagina's" as an editor sees it, with a page live, one waiting for the
// web developer, one sent back and a draft that was never live, and the line that the web developer adds and removes
// pages (Default); the same list as the web developer sees it, with "Nieuwe pagina", "Wacht op jou" and "Verwijderen" in
// the ⋯ of a page (WebDeveloper); a site without pages (Empty); and the page when loading fails (Failed). Mock Service
// Worker answers the pages, their versions, the web developer's first name and the people who changed them.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { MONEY_PEOPLE } from '@/materials/dashboard/money/CostsPage/CostsPage.stories';

import SitePagesPage from './SitePagesPage';

// "Over DAC" as the pages table gives it for the list: the page the stories of the page editor open.
export const ABOUT_PAGE = {
	id: 2,
	path: '/over-dac',
	title: 'Over DAC',
	icon: 'users',
	live_version_id: 21,
};

// Every page with its live version, oldest first, as the pages table gives them for the list.
export const PAGES = [
	{
		id: 1,
		path: '/',
		title: 'Home',
		icon: 'home',
		live_version_id: 11,
	},
	ABOUT_PAGE,
	{
		id: 3,
		path: '/help-mee',
		title: 'Help mee',
		icon: 'heart',
		live_version_id: 31,
	},
	{
		id: 4,
		path: '/huisregels',
		title: 'Huisregels',
		icon: 'book',
		live_version_id: null,
	},
];

// The open and live versions, as the page_versions table gives them for the list: "Over DAC" waits, "Help mee" was sent
// back, "Huisregels" is a draft.
const VERSIONS = [
	{
		id: 11,
		page_id: 1,
		status: 'live',
		edited_by: 2,
		edited_at: '2026-11-20T10:00:00Z',
	},
	{
		id: 21,
		page_id: 2,
		status: 'live',
		edited_by: 3,
		edited_at: '2026-11-18T16:30:00Z',
	},
	{
		id: 22,
		page_id: 2,
		status: 'waiting',
		edited_by: 1,
		edited_at: '2026-12-10T14:02:00Z',
	},
	{
		id: 31,
		page_id: 3,
		status: 'live',
		edited_by: 2,
		edited_at: '2026-11-02T09:15:00Z',
	},
	{
		id: 32,
		page_id: 3,
		status: 'returned',
		edited_by: 3,
		edited_at: '2026-12-08T11:40:00Z',
	},
	{
		id: 41,
		page_id: 4,
		status: 'draft',
		edited_by: 1,
		edited_at: '2026-12-09T20:15:00Z',
	},
];

// The menu bars and footers that are live, as the pages table gives them with their live version: Home's menu bar links
// to "Over DAC" and "Help mee", so removing either says the link would lead nowhere.
export const LIVE_PARTS = [
	{
		live_version: {
			navigation: {
				items: [
					{
						value: 'Over DAC',
						url: '/over-dac',
					},
					{
						value: 'Help mee',
						url: '/help-mee',
					},
				],
			},
			footer: {
				about: 'De grootste anime community van Nederland.',
			},
		},
	},
];

// The requests of the list: the pages and the live menu bars and footers come from the same table, told apart by the
// filter on live_version_id that only the second has.
const ANSWERS = [
	http.get('*/rest/v1/pages', ({ request }) => HttpResponse.json(new URL(request.url).searchParams.has('live_version_id') ? LIVE_PARTS : PAGES)),
	http.get('*/rest/v1/page_versions', () => HttpResponse.json(VERSIONS)),
	http.post('*/rest/v1/rpc/web_developer_name', () => HttpResponse.json('Second')),
	http.post('*/rest/v1/rpc/content_people', () => HttpResponse.json(MONEY_PEOPLE)),
];

const meta: Meta<typeof SitePagesPage> = {
	title: 'Dashboard/Content/SitePagesPage',
	component: SitePagesPage,
	excludeStories: ['ABOUT_PAGE', 'PAGES', 'LIVE_PARTS'],
	parameters: {
		layout: 'padded',
		dashboard: true,
		dashboardFrame: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/',
			},
		},
		msw: ANSWERS,
		docs: {
			description: {
				component: '"Inhoud › Pagina\'s": every page of the site with its step, when it was last changed and by whom. A row opens the page in the page editor; only the web developer adds and removes pages.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof SitePagesPage>;

export const Default: Story = {};

export const WebDeveloper: Story = {
	parameters: {
		dashboard: 'web-developer',
	},
};

export const Empty: Story = {
	parameters: {
		msw: [
			http.get('*/rest/v1/pages', () => HttpResponse.json([])),
			http.get('*/rest/v1/page_versions', () => HttpResponse.json([])),
			http.post('*/rest/v1/rpc/web_developer_name', () => HttpResponse.json('Second')),
		],
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
