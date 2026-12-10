// What: reads the evenings that come back every week, for the Elke week block, in the order of the week.
// Why: the site is built ahead of time, so Elke week shows what Evenementen has published at the build; the page
// editor's preview reads the same in the browser.
// Use: `load: loadWeeklyEventTabs` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadWeeklyEventTabs(supabase);`, then `fill(block.props)` for each WeeklyEventTabs block.

import { loadSiteEvents } from '@/data/events/siteEvents';
import type { BlockLoader } from '@/lib/content/pageVersion';


import type { WeeklyEvening } from './WeeklyEventTabs';

export const loadWeeklyEventTabs: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const evenings: WeeklyEvening[] = [];

	for (const event of events) {
		if (event.evening) {
			evenings.push(event.evening);
		}
	}

	const eveningsInWeekOrder = evenings.toSorted((first, second) => first.weekday - second.weekday);

	return () => ({ items: eveningsInWeekOrder });
};
