// What: reads the next three events for the agenda of Home, each as a row of the agenda without who goes and what it
// costs: those stand on the event's own page.
// Why: the site is built ahead of time, so Home shows what Evenementen has published at the build; the page editor's
// preview reads the same in the browser.
// Use: `load: loadEventList` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadEventList(supabase);`, then `fill(block.props)` for each EventListBlock block.

import { loadSiteEvents } from '@/data/events/siteEvents';
import type { BlockLoader } from '@/lib/content/pageVersion';
import type { EventRowsItem } from '@/materials/components/EventRows/EventRows';


// How many coming events the block shows.
const EVENT_COUNT = 3;

export const loadEventList: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const comingEvents = events.filter((event) => event.isComing);
	const nextEvents = comingEvents.slice(0, EVENT_COUNT);

	const items: EventRowsItem[] = nextEvents.map((event) => ({
		...event.agendaItem,
		cost: undefined,
	}));

	return () => ({ items });
};
