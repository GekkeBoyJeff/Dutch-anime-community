// What: reads the next coming events for "Ook in de agenda", each as a card.
// Why: the site is built ahead of time, so the cards show what Evenementen has published at the build; the page
// editor's preview reads the same in the browser.
// Use: `load: loadEventGrid` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadEventGrid(supabase);`, then `fill(block.props)` for each EventGrid block.

import { loadSiteEvents } from '@/data/events/siteEvents';
import type { BlockLoader } from '@/lib/content/pageVersion';


// How many coming events the block shows.
const CARD_COUNT = 3;

export const loadEventGrid: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const comingEvents = events.filter((event) => event.isComing);
	const cards = comingEvents.slice(0, CARD_COUNT).map((event) => event.card);

	return () => ({ items: cards });
};
