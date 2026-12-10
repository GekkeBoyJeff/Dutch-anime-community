// What: reads the published events for the EventDetail block, which shows the one event its stored slug names.
// Why: the editor stores only the slug; everything else of the event (its page, its sign-up button) comes from
// Evenementen at the build, and in the page editor's preview from the browser.
// Use: `load: loadEvent` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadEvent(supabase);`, then `fill(block.props)` for each EventDetail block.

import { loadSiteEvents } from '@/data/events/siteEvents';
import type { BlockLoader } from '@/lib/content/pageVersion';


export const loadEvent: BlockLoader = async (supabase) => {
	const events = await loadSiteEvents(supabase);

	return (props) => {
		const event = events.find((published) => published.slug === props.slug);

		// No published event with this slug: the site leaves the block out, and the preview shows it as stored.
		if (!event) {
			return undefined;
		}

		// "Ik ga" leads to signing in, and back to the event's own page.
		return {
			...event.page,
			signUpUrl: `/login/?terug=${encodeURIComponent(`/events/${event.slug}/`)}`,
		};
	};
};
