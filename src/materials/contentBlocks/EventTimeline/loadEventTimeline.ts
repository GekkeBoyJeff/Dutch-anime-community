// What: reads the coming events for the EventTimeline block, each as a day on the agenda's line, with how many go and
// the places left as they are now.
// Why: the site is built ahead of time, so the agenda shows what Evenementen has published at the build; the page
// editor's preview reads the same in the browser. Who goes is written in too, so the page is drawn with it from the
// start; the block brings it up to date in the browser (useWhoGoes) without the cards changing size.
// Use: `load: loadEventTimeline` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadEventTimeline(supabase);`, then `fill(block.props)` for each EventTimeline block.

import { loadWhoGoes } from '@/lib/loadWhoGoes';
import type { BlockLoader } from '@/lib/pageVersion';

import { loadSiteEvents } from '../loadSiteEvents';

export const loadEventTimeline: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);
	const comingEvents = events.filter((event) => event.isComing);
	const whoGoes = await loadWhoGoes(supabase, comingEvents.map((event) => event.slug));

	const agendaEvents = comingEvents.map((event) => {
		const live = whoGoes.get(event.slug);

		if (!live) {
			return event.agendaItem;
		}

		// The countdown ("over 7 dagen") is left to the browser: written at the build it would be out of date tomorrow.
		return {
			...event.agendaItem,
			// Nobody yet is left out: "0 gaan" says nothing a newcomer needs.
			going: live.going > 0 ? live.going : undefined,
			faces: live.faces,
			placesLeft: live.placesLeft,
		};
	});

	return () => ({ items: agendaEvents });
};
