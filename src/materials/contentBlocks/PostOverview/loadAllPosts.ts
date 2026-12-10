// What: reads every published post for the news overview, each as a card.
// Why: the site is built ahead of time, so the overview shows what Inhoud › Posts has published at the build; the page
// editor's preview reads the same in the browser.
// Use: `load: loadAllPosts` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadAllPosts(supabase);`, then `fill(block.props)` for each PostOverview block.

import { loadSitePosts } from '@/data/content/sitePosts';
import type { BlockLoader } from '@/lib/content/pageVersion';


export const loadAllPosts: BlockLoader = async (supabase) => {
	const posts = await loadSitePosts(supabase);
	const cards = posts.map((post) => post.card);

	return () => ({ items: cards });
};
