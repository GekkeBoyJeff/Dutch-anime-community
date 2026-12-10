// What the editors' preview of the site loads: the version of a page that is not live yet with what it holds for its
// frame, or a post shaped as the site's article (toArticle); and what its blocks, its menu bar and its footer show from
// other modules, read by the site's own loaders. It runs in the browser with the editor's session, so RLS gives a draft
// only to "Inhoud"; anyone else sees what is live.

import { loadContentPeople } from '@/data/content/contentPeople';
import { loadBlockFills } from '@/data/content/livePage';
import { loadFramePages } from '@/data/content/pageFrame';
import type { FramePage } from '@/data/content/pageFrame';
import { SITE_POST_COLUMNS, toArticle } from '@/data/content/sitePosts';
import { loadTeamFaces } from '@/data/members/team';
import { getSupabase } from '@/data/supabase';
import type { SiteNavigation } from '@/lib/content/buildNavigation';
import type { PageBlock } from '@/lib/content/pageVersion';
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

// What the blocks of the previewed page show from other modules, read as the build reads it (loadBlockFills) but with
// the signed-in client, which only src/data may hold.
export const loadPageFills = (blockNames: string[]) => loadBlockFills(blockNames, getSupabase());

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
