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

import { getMediaUrl } from '@/data/content/mediaPhotos';
import { buildPageFrame, loadFramePages, type PageFrame } from '@/data/content/pageFrame';
import { loadPublishedPosts } from '@/data/content/sitePosts';
import { loadPublishedEvents } from '@/data/events/siteEvents';
import { loadTeamFaces } from '@/data/members/team';
import { getBuildSupabase } from '@/data/supabase';
import { buildPostSitePath } from '@/lib/content/buildContentUrls';
import { fillBlock } from '@/lib/content/pageVersion';
import type { FillBlock, PageBlock, PageSettings } from '@/lib/content/pageVersion';
import { buildEventSitePath } from '@/lib/events/buildEventUrls';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';
import type { Database } from '@/types/database.types';

// A page as the site builds it: its settings and its blocks without the hidden ones.
export type SitePage = {
	settings: PageSettings;
	blocks: PageBlock[];
};

// The addresses of the pages that are on the site, for the catch-all page to build. The site reads only pages with a
// live version (RLS), so a page that was never approved has no address yet.
export const loadPagePaths = async (): Promise<string[]> => {
	const { data } = await getBuildSupabase()
		.from('pages')
		.select('path')
		.eq('is_visible', true)
		.throwOnError();

	return data.map((page) => page.path);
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
		// An editor gives a page its path without the slash the site's addresses end in; Home is the site itself.
		path: page.path === '/' ? '/' : `${page.path}/`,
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
// loader (its `load` in contentBlocks.ts) reads once with the given client, and gives how to fill every block of that
// kind. The build reads signed out (getBuildSupabase), the editors' preview with the signed-in client.
export const loadBlockFills = async (blockNames: string[], supabase: SupabaseClient<Database>): Promise<Record<string, FillBlock>> => {
	const fills: Record<string, FillBlock> = {};

	await Promise.all(blockNames.map(async (kind) => {
		const load = CONTENT_BLOCKS[kind]?.load;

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

// What every page holds for the frame, and the team's faces, read once while a page is built (React's cache).
const loadBuildFramePages = cache(() => loadFramePages(getBuildSupabase()));
const loadBuildTeamFaces = cache(() => loadTeamFaces(getBuildSupabase()));

// The menu bar and the footer around an address: the page's own or Home's, or for an address the code makes (an event,
// a post, sign-in) those of the nearest page above it.
export const loadPageFrame = async (path: string): Promise<PageFrame> => {
	const [pages, teamFaces] = await Promise.all([
		loadBuildFramePages(),
		loadBuildTeamFaces(),
	]);

	return buildPageFrame(pages, path, teamFaces);
};
