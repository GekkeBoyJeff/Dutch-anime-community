// What: loads the site while it is built: the addresses of its pages, a page's settings and its blocks (filled with what
// is published: events, posts, the team), and the menu bar and footer around an address.
// Why: every content page is a page in Supabase, made in the page editor; the build reads its live version from the
// project LOCAL_DEV picks in .env.local (the test project or live). The menu bar and the footer are Home's, or a page's
// own (buildPageFrame.ts).
// Use: const { blocks } = await loadPage('/agenda'); const frame = await loadPageFrame('/agenda');

import { notFound } from 'next/navigation';
import { cache } from 'react';

import type { FillBlock, PageBlock, PageSettings } from '@/lib/pageVersion';
import { CONTENT_BLOCKS } from '@/materials/contentBlocks/contentBlocks';

import { buildPageFrame, loadFramePages, type PageFrame } from './buildPageFrame';
import { getBuildSupabase } from './getBuildSupabase';
import { loadTeamFaces } from './loadTeamFaces';

// A page as the site builds it: its settings and its blocks, without the hidden ones.
export type SitePage = {
	settings: PageSettings;
	blocks: PageBlock[];
};

// The addresses of the pages that are on the site, for the catch-all page to build. The site reads only pages with a
// live version (RLS), so a page that was never approved has no address yet.
export const loadPagePaths = async (): Promise<string[]> => {
	const { data, error } = await getBuildSupabase()
		.from('pages')
		.select('path')
		.eq('is_visible', true);

	if (error) {
		throw error;
	}

	return data.map((page) => page.path);
};

// The page at an address with the blocks of its live version, as stored.
const loadPageFromDatabase = async (pagePath: string): Promise<SitePage> => {
	const { data, error } = await getBuildSupabase()
		.from('pages')
		.select('title, path, description, share_image_path, is_visible, active_menu_url, live_version:page_versions!pages_live_version_id_fkey (blocks)')
		.eq('path', pagePath)
		.maybeSingle();

	if (error) {
		throw error;
	}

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

// The blocks of a page with what they show from other modules (events, posts, the team, the supporters) laid over their
// stored props. Each kind of block with a loader (its `load` in contentBlocks.ts) reads once, then fills every block of
// that kind. A block whose fill gives nothing (an EventDetail block without a published event) is left out of the
// site.
const fillPageBlocks = async (blocks: PageBlock[]): Promise<PageBlock[]> => {
	const supabase = getBuildSupabase();
	const kinds = new Set(blocks.map((block) => block.block));
	const fills: Record<string, FillBlock> = {};

	await Promise.all([...kinds].map(async (kind) => {
		const load = CONTENT_BLOCKS[kind]?.load;

		if (load) {
			fills[kind] = await load(supabase);
		}
	}));

	const filledBlocks: PageBlock[] = [];

	for (const block of blocks) {
		const fill = fills[block.block];

		if (!fill) {
			filledBlocks.push(block);
			continue;
		}

		const data = fill(block.props);

		if (data) {
			filledBlocks.push({
				...block,
				// The stored props are JSON; what a loader gives is the block's own props, which are JSON as well.
				props: {
					...block.props,
					...data,
				} as PageBlock['props'],
			});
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
