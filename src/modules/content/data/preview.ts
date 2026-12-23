// What the editors' preview of the site loads: the version of a page that is not live yet with what it holds for its
// frame, or a post shaped as the site's article (toArticle); and what its blocks, its menu bar and its footer show from
// other modules, read by the site's own loaders. It runs in the browser with the editor's session, so RLS gives a draft
// only to "Inhoud"; anyone else sees what is live.

import { keepPreviousData, queryOptions } from '@tanstack/react-query';

import { getSupabase } from '@/data/supabase';
import type { FooterProps } from '@/materials/structures/Footer/Footer';
import type { ArticlePost } from '@/modules/content/components/Article/Article';
import { loadContentPeople } from '@/modules/content/data/contentPeople';
import { loadBlockFills } from '@/modules/content/data/livePage';
import { loadFramePages } from '@/modules/content/data/pageFrame';
import type { FramePage } from '@/modules/content/data/pageFrame';
import { SITE_POST_COLUMNS, toArticle } from '@/modules/content/data/sitePosts';
import type { SiteNavigation } from '@/modules/content/lib/buildNavigation';
import { fillBlock } from '@/modules/content/lib/pageVersion';
import type { FillBlock, PageBlock } from '@/modules/content/lib/pageVersion';
import { loadSiteEvents } from '@/modules/events/data/siteEvents';
import { findNextEventCard } from '@/modules/events/lib/findNextEventCard';
import { loadTeamFaces } from '@/modules/members/data/team';

// What the preview shows: a page's blocks with what it holds for its frame (its address, its own menu bar and footer,
// its current item), a post, or nothing (no such row, or not allowed to see it).
export type PreviewContent =
	| { kind: 'page'; blocks: PageBlock[]; frame?: FramePage }
	| { kind: 'post'; post: ArticlePost }
	| { kind: 'nothing' };

// The open version of a page (a draft, or waiting for approval) for Inhoud, otherwise the live version, with what it
// holds for its frame. RLS gives a draft only to Inhoud, so anyone else sees the page as it is live.
const loadPageVersion = async (pageId: number): Promise<PreviewContent> => {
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
const loadPost = async (postId: number): Promise<ArticlePost | undefined> => {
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

// The page (?pagina=) or the post (?post=) the address names, or nothing without either.
const loadPreview = async (pageId: number, postId: number): Promise<PreviewContent> => {
	if (pageId) {
		return loadPageVersion(pageId);
	}

	if (postId) {
		const post = await loadPost(postId);

		return post
			? {
				kind: 'post',
				post,
			}
			: { kind: 'nothing' };
	}

	return { kind: 'nothing' };
};

// What the preview at /voorbeeld/ shows before the page editor sends anything: the open version of a page, or a post.
export const previewQuery = (pageId: number, postId: number) => queryOptions({
	queryKey: ['content', 'preview', pageId, postId],
	queryFn: () => loadPreview(pageId, postId),
});

// What the blocks show from other modules (events, posts, the team, the supporters), read as the site's build reads it
// (loadBlockFills) but with the signed-in client, so the preview shows what the site will show. It is read for the kinds
// of block on the page (their names, sorted, in one string), so it loads again only when a kind is added or removed:
// typing changes the blocks' own props, which are filled at once with what is already read. Until the first read is
// done, or when it fails, the blocks show what is stored in them.
export const pageFillsQuery = (blockNames: string) => queryOptions({
	queryKey: ['content', 'preview', 'fills', blockNames],
	queryFn: () => loadBlockFills(blockNames.split(' '), getSupabase()),
	enabled: blockNames !== '',
	// The blocks keep what the last read filled in while the next kind of block is read.
	placeholderData: keepPreviousData,
});

// The blocks with what was read laid over their stored props. A block whose fill gives nothing keeps what is stored,
// so an EventDetail block without a chosen event still asks to choose one; the built site (livePage.ts) leaves such a
// block out instead.
export const fillPreviewBlocks = (blocks: PageBlock[], pageFills: Record<string, FillBlock>): PageBlock[] => blocks.map((block) => fillBlock(block, pageFills[block.block]) ?? block);

// What the menu bar and the footer around a previewed page need: what every live page holds for the frame (its address,
// its own menu bar and footer or none, its current item), and for a card that asks for them the team's faces and the
// next event.
const loadPreviewFrame = async () => {
	const [pages, teamFaces, events] = await Promise.all([
		loadFramePages(getSupabase()),
		loadTeamFaces(getSupabase()),
		loadSiteEvents(getSupabase()),
	]);

	return {
		pages,
		fills: {
			teamFaces,
			nextEvent: findNextEventCard(events),
		},
	};
};

// What every page on the site holds for the frame, the team's faces and the next event: the preview draws the frame of
// a page (its own menu bar and footer, or Home's) from these the way the build draws it (buildPageFrame). Without them
// the page shows without its menu bar and footer.
export const previewFrameQuery = () => queryOptions({
	queryKey: ['content', 'preview', 'frame'],
	queryFn: loadPreviewFrame,
});
