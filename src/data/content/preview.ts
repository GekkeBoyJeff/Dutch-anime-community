// What the editors' preview of the site loads: the version of a page that is not live yet with what it holds for its
// frame, or a post shaped as the site's article (toArticle); and what its blocks, its menu bar and its footer show from
// other modules, read by the site's own loaders. It runs in the browser with the editor's session, so RLS gives a draft
// only to "Inhoud"; anyone else sees what is live.

import { useEffect, useState } from 'react';

import { loadContentPeople } from '@/data/content/contentPeople';
import { loadBlockFills } from '@/data/content/livePage';
import { loadFramePages } from '@/data/content/pageFrame';
import type { FramePage } from '@/data/content/pageFrame';
import { SITE_POST_COLUMNS, toArticle } from '@/data/content/sitePosts';
import { loadTeamFaces } from '@/data/members/team';
import { getSupabase } from '@/data/supabase';
import type { SiteNavigation } from '@/lib/content/buildNavigation';
import { fillBlock } from '@/lib/content/pageVersion';
import type { FillBlock, PageBlock } from '@/lib/content/pageVersion';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import type { ArticlePost } from '@/materials/structures/Article/Article';
import type { FooterProps } from '@/materials/structures/Footer/Footer';

// What the preview shows: still loading, a page's blocks with what it holds for its frame (its address, its own menu
// bar and footer, its current item), a post, or nothing (no such row, or not allowed to see it).
export type PreviewContent =
	| { kind: 'loading' }
	| { kind: 'page'; blocks: PageBlock[]; frame?: FramePage }
	| { kind: 'post'; post: ArticlePost }
	| { kind: 'nothing' };

// The open version of a page (a draft, or waiting for approval) for Inhoud, otherwise the live version, with what it
// holds for its frame. RLS gives a draft only to Inhoud, so anyone else sees the page as it is live.
export const loadPageVersion = async (pageId: number): Promise<PreviewContent> => {
	const { data } = await getSupabase()
		.from('page_versions')
		.select('blocks, status, path, navigation, footer, active_menu_url')
		.eq('page_id', pageId)
		.in('status', ['draft', 'waiting', 'returned', 'live'])
		.throwOnError();

	const open = data.find((version) => version.status !== 'live') ?? data[0];

	if (!open) {
		return { kind: 'nothing' };
	}

	return {
		kind: 'page',
		blocks: open.blocks as PageBlock[],
		frame: {
			path: open.path ?? '/',
			// Stored as the props of Navigation and Footer (JSON); null means the page follows Home.
			navigation: (open.navigation ?? undefined) as SiteNavigation | undefined,
			footer: (open.footer ?? undefined) as FooterProps | undefined,
			activeMenuUrl: open.active_menu_url ?? undefined,
		},
	};
};

// A post as the site's article, with what sits beside it. The post is read by id, so RLS shows "Inhoud" a draft, which
// has no address or publishing moment yet: it shows as published now. loadContentPeople gives the name of who published
// it, or of who made a draft.
export const loadPost = async (postId: number): Promise<ArticlePost | undefined> => {
	const supabase = getSupabase();
	const { data: post } = await supabase
		.from('posts')
		.select(`${SITE_POST_COLUMNS}, published_by, created_by`)
		.eq('id', postId)
		.maybeSingle()
		.throwOnError();

	if (!post) {
		return undefined;
	}

	const authorId = post.published_by ?? post.created_by;
	const people = await loadContentPeople([authorId]);
	const author = authorId === null ? undefined : people.get(authorId);

	return toArticle(post, post.slug ?? 'voorbeeld', post.published_at ?? new Date().toISOString(), author?.name ?? 'Verwijderd lid', supabase);
};

// How long the preview waits after a kind of block was added or removed before it reads the data again, so a few quick
// changes in the editor lead to one read.
const DATA_DELAY_MS = 300;

// What the blocks show from other modules (events, posts, the team, the supporters), read as the site's build reads it
// (loadBlockFills) but with the signed-in client, so the preview shows what the site will show. It is read once for the kinds of block on the page, and again only when
// a kind is added or removed: typing changes the blocks' own props, which are filled at once with what is already read.
// Until the first read is done, the blocks show what is stored in them.
export const usePageFills = (blocks: PageBlock[]): Record<string, FillBlock> | undefined => {
	const [pageFills, setPageFills] = useState<Record<string, FillBlock>>();
	const names = new Set(blocks.map((block) => block.block));
	const blockNames = [...names].toSorted().join(' ');

	useEffect(() => {
		if (!blockNames) {
			return undefined;
		}

		// A read that a newer one replaced may not finish last and win.
		let isCurrent = true;
		const timer = window.setTimeout(() => {
			loadBlockFills(blockNames.split(' '), getSupabase())
				.then((loaded) => {
					if (isCurrent) {
						setPageFills(loaded);
					}
				})
				// Without the data the blocks keep showing what is stored in them.
				.catch(() => undefined);
		}, DATA_DELAY_MS);

		return () => {
			isCurrent = false;
			window.clearTimeout(timer);
		};
	}, [blockNames]);

	return pageFills;
};

// The blocks with what was read laid over their stored props. A block whose fill gives nothing keeps what is stored,
// so an EventDetail block without a chosen event still asks to choose one; the built site (livePage.ts) leaves such a
// block out instead.
export const fillPreviewBlocks = (blocks: PageBlock[], pageFills: Record<string, FillBlock>): PageBlock[] => blocks.map((block) => fillBlock(block, pageFills[block.block]) ?? block);

// What the menu bar and the footer around a previewed page need: what every live page holds for the frame (its address,
// its own menu bar and footer or none, its current item), and the team's faces for a card that asks for them.
export type LoadedPreviewFrame = {
	pages: FramePage[];
	teamFaces: AvatarProps[];
};

export const loadPreviewFrame = async (): Promise<LoadedPreviewFrame> => {
	const [pages, teamFaces] = await Promise.all([
		loadFramePages(getSupabase()),
		loadTeamFaces(getSupabase()),
	]);

	return {
		pages,
		teamFaces,
	};
};
