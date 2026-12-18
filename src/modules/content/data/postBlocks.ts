// The posts the site's content blocks show, each as a card. A block's loader runs once per page: with the signed-out
// client in the build, so it reads only what is published, and with the signed-in client in the page editor's preview.
// contentBlocks.ts gives each block its loader.

import { loadSitePosts } from '@/modules/content/data/sitePosts';
import type { BlockLoader } from '@/modules/content/lib/pageVersion';

// How many posts the block shows.
const POST_COUNT = 3;

// PostGrid: the newest published posts, each as a card.
export const loadPostGrid: BlockLoader = async (supabase) => {
	const posts = await loadSitePosts(supabase);
	const cards = posts.map((post) => post.card);
	const newestCards = cards.slice(0, POST_COUNT);

	return () => ({ items: newestCards });
};

// PostOverview (the news overview): every published post, each as a card.
export const loadAllPosts: BlockLoader = async (supabase) => {
	const posts = await loadSitePosts(supabase);
	const cards = posts.map((post) => post.card);

	return () => ({ items: cards });
};
