// What: lets a link of the dashboard open its page with a short transition: the page on screen leaves as a picture,
// fading out, or sliding aside on the way to a page beside it in the same module, while the new page is already
// there underneath and enters with its wave (DashboardPage.scss). The dashboard's layout makes the function
// (useCreatePageTransition) and hands it to the links through PageTransitionContext; Interactive calls it when
// Next.js is about to navigate.
// Why: only the page moves, and how it moves says where you went: to another module, to a page beside this one, or
// into a detail. The menu and the bars are never part of the picture, so they can be tapped throughout, and the new
// page is the real page, not a picture of it. Outside the dashboard there is no function, so the site's links
// navigate as they always did.
// Use: const startPageTransition = usePageTransition(); if (startPageTransition?.(url, link, isScrollKept)) { event.preventDefault(); }

import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useRef } from 'react';

import type { ViewerMap } from '@/lib/dashboardModules';
import { getPageTransition } from '@/lib/getPageTransition';
import type { PageTransition } from '@/lib/getPageTransition';

// Starts the move to `url` after a click on `link`, and says whether it did: then the transition navigates, not the
// link.
export type StartPageTransition = (url: string, link: HTMLElement, isScrollKept: boolean) => boolean;

// The function the links call. Without the dashboard's layout around them it starts nothing, so the link navigates.
export const PageTransitionContext = createContext<StartPageTransition>(() => false);

export const usePageTransition = () => useContext(PageTransitionContext);

// The longest the screen may stand still while the next page is not there yet (a page that was not fetched ahead):
// then the transition is skipped, and the page appears as soon as it is there.
const UPDATE_TIMEOUT_MS = 500;

// A link in a dialog or a menu navigates without the transition: the browser draws the picture of the old page above
// everything, so the dialog or menu that closes would vanish under it.
const OVERLAY_SELECTOR = '[role="dialog"], [role="menu"]';

// Whether a move gets the transition: not when it stays on its page, under "reduce motion", in a browser without view
// transitions (it then shows the new page at once, with its wave), or from a link in a dialog or a menu.
const isTransitionShown = (kind: PageTransition, link: HTMLElement): boolean => {
	const isMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	return kind !== 'none' && !isMotionReduced && 'startViewTransition' in document && !link.closest(OVERLAY_SELECTOR);
};

// The part of the page that the panel shows, as the clip of the old page's picture. A picture is never cut off by a
// parent that scrolls, so on a phone, where the panel scrolls, the whole page would show over the bar at the top and
// below the screen. On a tablet and a desktop the window scrolls, and the clip only follows the panel's edges.
const getPageClip = (page: Element, panel: Element): string => {
	const pageBox = page.getBoundingClientRect();
	const panelBox = panel.getBoundingClientRect();

	return `inset(${panelBox.top - pageBox.top}px ${pageBox.right - panelBox.right}px ${pageBox.bottom - panelBox.bottom}px ${panelBox.left - pageBox.left}px)`;
};

// Gets the page on screen ready for its picture. The kind stays on <html> until the next navigation, because the new
// page's wave reads it, and taking it off while the wave still runs would make the wave jump. The phase "old" names
// the page for the picture that leaves; the update turns it into "new" once the picture is taken.
const markOldPage = (kind: PageTransition) => {
	const root = document.documentElement;
	const page = document.querySelector('.dashboard-page');
	const panel = page?.closest('.dashboard-shell-panel');

	if (page && panel) {
		root.style.setProperty('--dashboard-page-clip', getPageClip(page, panel));
	}

	root.dataset.pageTransition = kind;
	root.dataset.pageTransitionPhase = 'old';
};

// Makes the dashboard's page transition, for its layout: `startPageTransition` for the links, and `finishPageUpdate`,
// which the layout calls each time a new address is on screen. The browser's own view transition
// (document.startViewTransition) is started here, because React's <ViewTransition> does not start one for a
// navigation in this app.
export const useCreatePageTransition = (map?: ViewerMap) => {
	const router = useRouter();
	// Lets the transition that waits for its page go on (finishPageUpdate).
	const resolvePendingUpdate = useRef<() => void>(undefined);
	// The newest transition: only it takes its attributes off <html> when it ends, as a quick second click may already
	// have started the next one.
	const currentTransition = useRef<ViewTransition>(undefined);

	// The update of a transition, which the browser calls once it has the picture of the old page, and until whose
	// promise resolves it keeps the screen as it is. Next.js navigates only now, so the new page can never be drawn
	// before the picture is taken. The promise resolves once the new address is on screen, or after UPDATE_TIMEOUT_MS,
	// when the transition is skipped: the old page then shows again as it was, and the new one appears once it is
	// there, as after a navigation without a transition.
	const showNewPage = useCallback((url: string, isScrollKept: boolean, skip: () => void) => new Promise<void>((resolve) => {
		// A second click before the first page is there lets the first transition's wait end at once.
		resolvePendingUpdate.current?.();
		document.documentElement.dataset.pageTransitionPhase = 'new';

		const endWait = () => {
			resolvePendingUpdate.current = undefined;
			resolve();
		};
		const timeout = window.setTimeout(() => {
			delete document.documentElement.dataset.pageTransition;
			skip();
			endWait();
		}, UPDATE_TIMEOUT_MS);

		resolvePendingUpdate.current = () => {
			window.clearTimeout(timeout);
			endWait();
		};
		router.push(url, { scroll: !isScrollKept });
	}), [router]);

	const startPageTransition = useCallback<StartPageTransition>((url, link, isScrollKept) => {
		const from = new URL(window.location.href);
		const to = new URL(url, from);
		const kind = map ? getPageTransition([...map.modules, map.ownModule], from, to) : 'none';

		if (!isTransitionShown(kind, link)) {
			return false;
		}

		markOldPage(kind);

		const transition = document.startViewTransition(() => showNewPage(url, isScrollKept, () => transition.skipTransition()));

		currentTransition.current = transition;
		// A skipped transition (the timeout, or a second click) rejects `ready`; nothing waits for it.
		transition.ready.catch(() => undefined);
		transition.finished.finally(() => {
			if (currentTransition.current === transition) {
				delete document.documentElement.dataset.pageTransitionPhase;
				document.documentElement.style.removeProperty('--dashboard-page-clip');
			}
		});

		return true;
	}, [map, showNewPage]);

	// After a navigation that no transition started (the browser's back button, the search, a page that sends you on
	// after a save), the new page enters as it always does, so the kind of an earlier move goes.
	const finishPageUpdate = useCallback(() => {
		if (resolvePendingUpdate.current) {
			resolvePendingUpdate.current();
			return;
		}

		delete document.documentElement.dataset.pageTransition;
	}, []);

	return {
		startPageTransition,
		finishPageUpdate,
	};
};
