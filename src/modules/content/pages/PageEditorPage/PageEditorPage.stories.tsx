// Storybook stories for PageEditorPage: the page editor on an editor's draft of "Over DAC", with its first block chosen
// (Default); the same draft after the web developer sent it back with a word (Returned); the draft as the web developer
// opens it while it waits for them, on what it changes, with "Terugsturen" and "Goedkeuren en publiceren" (Review); a
// page that does not exist (Missing); and the editor when loading fails (Failed). Mock Service Worker answers the page,
// its versions, the other pages, Home's menu bar and footer, the web developer's first name, the people on the versions
// and the media library that a photo field opens. The page in the middle is a frame of /voorbeeld/, which Storybook does
// not serve, so the frame does not show the page there; the blocks, their fields and the bar around it do.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';

import { DRAFT_BLOCKS, HOME_FOOTER, HOME_NAVIGATION } from '@/modules/content/components/BlockList/BlockList.stories';
import { HEADER_BLOCK, LIVE_BLOCKS } from '@/modules/content/contentStoryData';
import { MEDIA } from '@/modules/content/pages/MediaPage/MediaPage.stories';
import { ABOUT_PAGE, LIVE_PARTS, PAGES } from '@/modules/content/pages/SitePagesPage/SitePagesPage.stories';
import { MONEY_PEOPLE } from '@/modules/money/pages/CostsPage/CostsPage.stories';
import type { Tables } from '@/types/database.types';

import PageEditorPage from './PageEditorPage';

// "Over DAC" of the list of pages, as the pages table gives it with .maybeSingle(): a list with one row.
const PAGE: Tables<'pages'>[] = [
	{
		...ABOUT_PAGE,
		description: 'Wie DAC is en wat we doen, online en in het echt.',
		share_image_path: null,
		is_visible: true,
		active_menu_url: '/over-dac',
		old_paths: [],
		created_at: '2026-11-15T10:00:00Z',
		created_by: 2,
	},
];

// The address of every page of the list, which this page cannot take, and which of them are on the site.
const PAGE_ADDRESSES = PAGES.map((page) => ({
	id: page.id,
	path: page.path,
	is_visible: page.live_version_id !== null,
	live_version_id: page.live_version_id,
}));

// Home's live menu bar and footer, as the pages table gives them with .single(): one object.
const HOME_PARTS = {
	live_version: {
		navigation: HOME_NAVIGATION,
		footer: HOME_FOOTER,
	},
};

// The open version: a draft of Name Surname, the member of the story dashboard, with a new title in "Tekst met beeld"
// and the block "Vragen" added. It follows Home's menu bar and footer.
const DRAFT: Tables<'page_versions'> = {
	id: 22,
	page_id: 2,
	status: 'draft',
	blocks: DRAFT_BLOCKS,
	title: 'Over DAC',
	path: '/over-dac',
	description: 'Wie DAC is en wat we doen, online en in het echt.',
	share_image_path: null,
	is_visible: true,
	active_menu_url: '/over-dac',
	navigation: null,
	footer: null,
	edited_by: 1,
	edited_at: '2026-12-10T14:02:00Z',
	sent_by: null,
	sent_at: null,
	message: null,
	decided_by: null,
	decided_at: null,
	return_message: null,
};

// The version that is live, and the one before it, which made the page.
const WERE_LIVE: Tables<'page_versions'>[] = [
	{
		...DRAFT,
		id: 21,
		status: 'live',
		blocks: LIVE_BLOCKS,
		edited_by: 3,
		edited_at: '2026-11-18T16:30:00Z',
		decided_by: 2,
		decided_at: '2026-11-20T10:00:00Z',
	},
	{
		...DRAFT,
		id: 20,
		status: 'replaced',
		blocks: [HEADER_BLOCK],
		edited_by: 2,
		edited_at: '2026-11-15T11:00:00Z',
		decided_by: 2,
		decided_at: '2026-11-15T12:00:00Z',
	},
];

// What the editor asks when it opens: the four reads of the pages table are told apart by what they ask (the page itself
// with select=*, Home's menu bar and footer by its path, the live menu bars and footers by their live version, and
// otherwise every page's address), then the versions of the page newest first, the web developer's first name, the
// people on the versions, and the photos of Media for a photo field.
const answerEditor = (page: Tables<'pages'>[], versions: Tables<'page_versions'>[]) => [
	http.get('*/rest/v1/pages', ({ request }) => {
		const params = new URL(request.url).searchParams;

		if (params.get('select') === '*') {
			return HttpResponse.json(page);
		}

		if (params.has('path')) {
			return HttpResponse.json(HOME_PARTS);
		}

		if (params.has('live_version_id')) {
			return HttpResponse.json(LIVE_PARTS);
		}

		return HttpResponse.json(PAGE_ADDRESSES);
	}),
	http.get('*/rest/v1/page_versions', () => HttpResponse.json(versions)),
	http.post('*/rest/v1/rpc/web_developer_name', () => HttpResponse.json('Second')),
	http.post('*/rest/v1/rpc/content_people', () => HttpResponse.json(MONEY_PEOPLE)),
	http.get('*/rest/v1/media', () => HttpResponse.json(MEDIA)),
];

const meta: Meta<typeof PageEditorPage> = {
	title: 'Dashboard/Content/PageEditorPage',
	component: PageEditorPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/inhoud/pagina/',
				query: { id: '2' },
			},
		},
		msw: answerEditor(PAGE, [DRAFT, ...WERE_LIVE]),
		docs: {
			description: {
				component: 'The page editor over the whole screen: the blocks of a page on the left, the page in the middle as it will be on the site, and the fields of the chosen block on the right. Every change is saved as a draft, which goes live only after the web developer approves it.',
			},
			story: {
				inline: false,
				height: '48rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PageEditorPage>;

export const Default: Story = {};

export const Returned: Story = {
	parameters: {
		msw: answerEditor(PAGE, [
			{
				...DRAFT,
				status: 'returned',
				sent_by: 1,
				sent_at: '2026-12-10T14:10:00Z',
				decided_by: 2,
				decided_at: '2026-12-10T16:00:00Z',
				return_message: 'De titel van de vragen mag korter.',
			},
			...WERE_LIVE,
		]),
	},
};

export const Review: Story = {
	parameters: {
		dashboard: 'web-developer',
		msw: answerEditor(PAGE, [
			{
				...DRAFT,
				status: 'waiting',
				edited_by: 3,
				sent_by: 3,
				sent_at: '2026-12-10T14:10:00Z',
				message: 'De vragen staan er nu bij.',
			},
			...WERE_LIVE,
		]),
	},
};

// The other reads run beside the page in one load, so they are answered too; otherwise the story would show the failed
// state.
export const Missing: Story = {
	parameters: {
		nextjs: {
			navigation: {
				query: { id: '99' },
			},
		},
		msw: answerEditor([], []),
	},
};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
