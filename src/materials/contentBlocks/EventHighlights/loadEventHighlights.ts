// What: reads the events for the agenda of Home: the next meetup large, the next events after it as cards, and the
// evenings of every week as rows.
// Why: the site is built ahead of time, so Home shows what Evenementen has published at the build; the page editor's
// preview reads the same in the browser.
// Use: `load: loadEventHighlights` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadEventHighlights(supabase);`, then `fill(block.props)` for each EventHighlights block.

import type { BlockLoader } from '@/lib/pageVersion';
import type { ListItemProps } from '@/materials/basics/ListItem/ListItem';

import { loadSiteEvents } from '../loadSiteEvents';

// How many events stand as cards after the next meetup.
const CARD_COUNT = 3;

export const loadEventHighlights: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const comingEvents = events.filter((event) => event.isComing);
	const nextMeetup = comingEvents.find((event) => event.kind === 'meetup');
	const eventsAfterIt = comingEvents.filter((event) => event !== nextMeetup).slice(0, CARD_COUNT);
	const weekly: ListItemProps[] = [];

	for (const event of events) {
		if (event.weeklyRow) {
			weekly.push(event.weeklyRow);
		}
	}

	return () => ({
		featured: nextMeetup?.featured,
		items: eventsAfterIt.map((event) => event.card),
		weekly,
	});
};
