// What: the card beside a menu that shows what comes next: the next event still to come, or, with none planned, the
// next evening that comes back every week. None when there is neither, so the menu shows no card.
// Why: the menu then keeps itself up to date; a card typed by hand stays on an evening long after it stopped.
// Use: const card = findNextEventCard(await loadSiteEvents(supabase)); (the events in the order they happen next)

import type { MenuFeaturedProps } from '@/materials/components/MenuFeatured/MenuFeatured';
import type { SiteEvent } from '@/modules/events/data/siteEvents';

export const findNextEventCard = (events: SiteEvent[]): MenuFeaturedProps | undefined => {
	const nextEvent = events.find((event) => event.isComing);

	if (nextEvent) {
		return nextEvent.menuCard;
	}

	return events.find((event) => event.evening !== undefined)?.menuCard;
};
