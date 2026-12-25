// What: loads the site while it is built: the addresses of its pages, a page's settings and its blocks (filled with what
// is published: events, posts, the team), the menu bar and footer around an address, and every address of the site with
// its title and its own photo (pages, events and posts) for the sitemap and the share cards. The editors' preview reads
// what its blocks show with the same loadBlockFills.
// Why: every content page is a page in Supabase, made in the page editor; the build reads its live version from the
// project LOCAL_DEV picks in .env.local (the test project or live). The menu bar and the footer are Home's, or a page's
// own (pageFrame.ts).
// Use: const { blocks } = await loadPage('/agenda'); const frame = await loadPageFrame('/agenda');
// const fills = await loadBlockFills(blockNames, supabase);

import type { SupabaseClient } from '@supabase/supabase-js';
import { notFound } from 'next/navigation';
import { cache } from 'react';

import { getBuildSupabase } from '@/data/supabase';
import { buildPageSitePath, buildPostSitePath } from '@/lib/urls/buildContentUrls';
import { buildEventSitePath } from '@/lib/urls/buildEventUrls';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import { getMediaUrl } from '@/modules/content/data/mediaPhotos';
import { buildPageFrame, loadFramePages, type PageFrame, type SiteNavigation } from '@/modules/content/data/pageFrame';
import type { BlockLoader, FillBlock, PageBlock, PageSettings } from '@/modules/content/data/sitePages';
import { loadPublishedPosts } from '@/modules/content/data/sitePosts';
import { fillBlock } from '@/modules/content/lib/pageVersion';
import { loadPublishedEvents } from '@/modules/events/data/siteEvents';
import { findNextEventCard } from '@/modules/events/lib/findNextEventCard';
import { loadTeamFaces } from '@/modules/members/data/team';
import type { Database } from '@/types/database.types';
import type { FooterProps } from '@/types/shapes';

// A page of the site as the build first reads it: its address, and the blocks of its live version as stored, with the
// menu bar and footer of its own when it has them (Home always has both).
export type StoredPage = {
	path: string;
	blocks: PageBlock[];
	navigation?: SiteNavigation;
	footer?: FooterProps;
};

// A page as the site builds it: its settings and its blocks without the hidden ones.
export type SitePage = {
	settings: PageSettings;
	blocks: PageBlock[];
};

// The pages that are on the site, for the catch-all page to build: their addresses, and the blocks, menu bar and footer
// of their live version as stored (the menu bar and footer as loadFramePages reads them), which the build lays beside
// their editor files (checkStoredBlocks). The site reads only pages with a live version (RLS), so a page that was never
// approved has no address yet.
export const loadStoredPages = async (): Promise<StoredPage[]> => {
	const [{ data }, framePages] = await Promise.all([
		getBuildSupabase()
			.from('pages')
			.select('path, live_version:page_versions!pages_live_version_id_fkey (blocks)')
			.eq('is_visible', true)
			.throwOnError(),
		loadFramePages(getBuildSupabase()),
	]);

	return data.map((page) => {
		const framePage = framePages.find((candidate) => candidate.path === page.path);

		return {
			path: page.path,
			blocks: (page.live_version?.blocks ?? []) as PageBlock[],
			navigation: framePage?.navigation,
			footer: framePage?.footer,
		};
	});
};

// One address of the site: its path ('/agenda/'), the title and kind its share card shows, the address of its own
// photo (a file of the site, /media/…, or one in Storage), which its share card is instead when it has one, and for a
// post when it was last saved. Pages and events have
// no such date the signed-out build may read, so the sitemap gives them none.
export type SiteAddress = {
	path: string;
	title: string;
	label?: string;
	imageUrl?: string;
	lastModified?: string;
};

// Every address of the site, for the sitemap and the share cards: its pages, its events and its posts. A page's photo
// is its share image ("Afbeelding bij delen"), an event's or a post's the one at the top of its page.
export const loadSiteAddresses = async (): Promise<SiteAddress[]> => {
	const [{ data: pages }, events, posts] = await Promise.all([
		getBuildSupabase()
			.from('pages')
			.select('path, title, share_image_path')
			.eq('is_visible', true)
			.throwOnError(),
		loadPublishedEvents(),
		loadPublishedPosts(),
	]);
	const pageAddresses = pages.map((page) => ({
		path: buildPageSitePath(page.path),
		title: page.title,
		imageUrl: page.share_image_path ? getMediaUrl(page.share_image_path, getBuildSupabase()) : undefined,
	}));
	const eventAddresses = events.map((event) => ({
		path: buildEventSitePath(event.slug),
		title: event.page.title,
		label: event.page.kind,
		imageUrl: event.page.media?.src,
	}));
	const postAddresses = posts.map((post) => ({
		path: buildPostSitePath(post.slug),
		title: post.article.title,
		label: post.card.label,
		imageUrl: post.article.media?.src,
		lastModified: post.updatedAt,
	}));

	return [...pageAddresses, ...eventAddresses, ...postAddresses];
};

// The page at an address with the blocks of its live version, as stored.
const loadPageFromDatabase = async (pagePath: string): Promise<SitePage> => {
	const { data } = await getBuildSupabase()
		.from('pages')
		.select('title, path, description, share_image_path, is_visible, active_menu_url, live_version:page_versions!pages_live_version_id_fkey (blocks)')
		.eq('path', pagePath)
		.maybeSingle()
		.throwOnError();

	if (!data?.live_version) {
		throw new Error(`There is no live page at ${pagePath} in the database.`);
	}

	return {
		settings: {
			title: data.title,
			path: data.path,
			description: data.description ?? '',
			shareImagePath: data.share_image_path ?? '',
			isVisible: data.is_visible,
			activeMenuUrl: data.active_menu_url ?? '',
		},
		blocks: data.live_version.blocks as PageBlock[],
	};
};

// What the blocks of these kinds show from other modules (events, posts, the team, the supporters): each kind with a
// loader (its `load` in contentBlocks.js) reads once with the given client, and gives how to fill every block of that
// kind. The build reads signed out (getBuildSupabase), the editors' preview with the signed-in client.
export const loadBlockFills = async (blockNames: string[], supabase: SupabaseClient<Database>): Promise<Record<string, FillBlock>> => {
	const fills: Record<string, FillBlock> = {};

	await Promise.all(blockNames.map(async (kind) => {
		const load = (CONTENT_BLOCKS as Record<string, { load?: BlockLoader }>)[kind]?.load;

		if (load) {
			fills[kind] = await load(supabase);
		}
	}));

	return fills;
};

// The blocks of a page with what they show from other modules laid over their stored props. A block whose fill gives
// nothing (an EventDetail block without a published event) is left out of the site.
const fillPageBlocks = async (blocks: PageBlock[]): Promise<PageBlock[]> => {
	const kinds = new Set(blocks.map((block) => block.block));
	const fills = await loadBlockFills([...kinds], getBuildSupabase());
	const filledBlocks: PageBlock[] = [];

	for (const block of blocks) {
		const filledBlock = fillBlock(block, fills[block.block]);

		if (filledBlock) {
			filledBlocks.push(filledBlock);
		}
	}

	return filledBlocks;
};

// The page at an address. A page that is off ("Op de site" in the editor) is not built: its address shows the site's
// 404 page. The blocks that show events, posts, the team or the supporters get what is published at build time
// (fillPageBlocks), whatever example data the stored block still holds. React's cache keeps the answer while one page
// is built, so the page and its metadata share one load.
export const loadPage = cache(async (pagePath: string): Promise<SitePage> => {
	const page = await loadPageFromDatabase(pagePath);

	if (!page.settings.isVisible) {
		notFound();
	}

	return {
		settings: page.settings,
		blocks: await fillPageBlocks(page.blocks.filter((block) => !block.hidden)),
	};
});

// What every page holds for the frame, the team's faces and the next event's card, read once while a page is built
// (React's cache).
const loadBuildFramePages = cache(() => loadFramePages(getBuildSupabase()));
const loadBuildTeamFaces = cache(() => loadTeamFaces(getBuildSupabase()));
const loadBuildNextEventCard = cache(async () => findNextEventCard(await loadPublishedEvents()));

// The menu bar and the footer around an address: the page's own or Home's, or for an address the code makes (an event,
// a post, sign-in) those of the nearest page above it.
export const loadPageFrame = async (path: string): Promise<PageFrame> => {
	const [pages, teamFaces, nextEvent] = await Promise.all([
		loadBuildFramePages(),
		loadBuildTeamFaces(),
		loadBuildNextEventCard(),
	]);

	return buildPageFrame(pages, path, {
		teamFaces,
		nextEvent,
	});
};
