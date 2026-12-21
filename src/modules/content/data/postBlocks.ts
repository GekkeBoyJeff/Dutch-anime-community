// The posts the site's content blocks show, each as a card, and the events that took place with their reports. A
// block's loader runs once per page: with the signed-out client in the build, so it reads only what is published, and
// with the signed-in client in the page editor's preview. contentBlocks.ts gives each block its loader.

import type { PhotoCardGridItem } from '@/materials/contentBlocks/PhotoCardGrid/PhotoCardGrid';
import { findEventReport, loadSitePosts } from '@/modules/content/data/sitePosts';
import type { BlockLoader } from '@/modules/content/lib/pageVersion';
import { loadSiteEvents } from '@/modules/events/data/siteEvents';

// How many posts the block shows.
const POST_COUNT = 3;

// PostGrid: the newest published posts, each as a card.
export const loadPostGrid: BlockLoader = async (supabase) => {
	const posts = await loadSitePosts(supabase);
	const cards = posts.map((post) => post.card);
	const newestCards = cards.slice(0, POST_COUNT);

	return () => ({ items: newestCards });
};

// How many events that took place PhotoCardGrid shows, a row on a desktop.
const PAST_EVENT_COUNT = 4;

// PhotoCardGrid with the source "Geweest": the newest events that took place (not the evenings that come back every
// week), each leading to its report with the report's main photo, or, without a report, to its own page with its own
// photo. A PhotoCardGrid with its own cards keeps them.
export const loadPastEventCards: BlockLoader = async (supabase) => {
	const [events, posts] = await Promise.all([loadSiteEvents(supabase), loadSitePosts(supabase)]);
	const pastEvents = events.filter((event) => event.isPast).toReversed();
	const cards: PhotoCardGridItem[] = [];

	for (const event of pastEvents.slice(0, PAST_EVENT_COUNT)) {
		const report = findEventReport(posts, event.slug);

		cards.push({
			...event.pastCard,
			media: report?.media ?? event.pastCard.media,
			url: report?.url ?? event.pastCard.url,
		});
	}

	return (props) => (props.source === 'pastEvents' ? { items: cards } : {});
};

// PostOverview (the news overview): every published post, each as a card.
export const loadAllPosts: BlockLoader = async (supabase) => {
	const posts = await loadSitePosts(supabase);
	const cards = posts.map((post) => post.card);

	return () => ({ items: cards });
};
