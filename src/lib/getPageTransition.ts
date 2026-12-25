// What: says how the dashboard moves from one address to the next: into a detail ('deeper') or out of it ('shallower'),
// to a page beside this one in the same module ('forward' to one further along, 'back' to one before it), to another
// module or any other move without a direction of its own, such as an item opened beside its list ('switch'), or not
// at all ('none').
// Why: the page transition (usePageTransition) reads the move from the map of modules and pages, so every link of the
// dashboard moves the same way without saying anything about it itself. A module's pages are in the order of its tabs
// and of the menu, so a page further along that order comes from the right.
// Use: const kind = getPageTransition(modules, new URL(window.location.href), new URL(url, window.location.href));

import { DASHBOARD_URL, findPlace, isFullScreenPage } from '@/lib/dashboardModules';
import type { DashboardModule } from '@/lib/dashboardModules';

// The kinds of move. usePageTransition.scss gives each its look: the page fades out ('switch'), slides aside as well
// ('forward', 'back', while DashboardPage.scss brings the new page in from the other side), or fades while the row and
// the detail's header turn into each other ('deeper', 'shallower').
export type PageTransition = 'switch' | 'forward' | 'back' | 'deeper' | 'shallower' | 'none';

// How deep an address is: its folders, and one more for a detail (?id=).
const getDepth = (url: URL): number => {
	const folders = url.pathname.split('/').filter(Boolean).length;

	return url.searchParams.has('id') ? folders + 1 : folders;
};

export const getPageTransition = (modules: DashboardModule[], from: URL, to: URL): PageTransition => {
	// Leaving the dashboard, or a tool that fills the screen, has no page in the frame that could move.
	if (!to.pathname.startsWith(DASHBOARD_URL) || isFullScreenPage(from.pathname) || isFullScreenPage(to.pathname)) {
		return 'none';
	}

	// The same page or the same detail: only a part of it (&deel=) or a filter changes, which has its own movement.
	if (from.pathname === to.pathname && from.searchParams.get('id') === to.searchParams.get('id')) {
		return 'none';
	}

	const fromPlace = findPlace(modules, from.pathname);
	const toPlace = findPlace(modules, to.pathname);

	if (!fromPlace.module || fromPlace.module !== toPlace.module) {
		return 'switch';
	}

	const fromDepth = getDepth(from);
	const toDepth = getDepth(to);

	// Only a detail has a header of its own for the row that opens it to turn into, also when its list is another page
	// of the module (the bans open a member's dossier). A page that opens one of its own items beside its list (?id= on
	// the page itself, as the inbox does) keeps its header.
	if (toPlace.isDetail && toDepth > fromDepth) {
		return 'deeper';
	}

	if (fromPlace.isDetail && toDepth < fromDepth) {
		return 'shallower';
	}

	if (fromPlace.page === toPlace.page || fromPlace.isDetail || toPlace.isDetail) {
		return 'switch';
	}

	const { pages } = fromPlace.module;
	const fromIndex = pages.findIndex((page) => page === fromPlace.page);
	const toIndex = pages.findIndex((page) => page === toPlace.page);

	return toIndex > fromIndex ? 'forward' : 'back';
};
