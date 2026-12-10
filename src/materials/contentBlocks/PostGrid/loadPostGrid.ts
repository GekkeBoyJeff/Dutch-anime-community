// What: reads the newest published posts for the PostGrid block, each as a card.
// Why: the site is built ahead of time, so the cards show what Inhoud › Posts has published at the build; the page
// editor's preview reads the same in the browser.
// Use: `load: loadPostGrid` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadPostGrid(supabase);`, then `fill(block.props)` for each PostGrid block.

import { loadSitePosts } from '@/data/content/sitePosts';
import type { BlockLoader } from '@/lib/content/pageVersion';


// How many posts the block shows.
const POST_COUNT = 3;

export const loadPostGrid: BlockLoader = async (supabase) => {
	const posts = await loadSitePosts(supabase);
	const cards = posts.map((post) => post.card);
	const newestCards = cards.slice(0, POST_COUNT);

	return () => ({ items: newestCards });
};
