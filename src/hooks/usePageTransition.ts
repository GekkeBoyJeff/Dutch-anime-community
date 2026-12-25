// What: lets a link of the dashboard open its page with a short transition: the page on screen leaves as a picture,
// fading out, or sliding aside on the way to a page beside it in the same module (usePageTransition.scss), while the
// new page is already there underneath and enters with its wave (DashboardPage.scss). Into a detail, the row or card
// that was tapped grows into the detail's header, its face or photo into the header's; out of it, the header shrinks
// back into that row when the list shows it. Every move starts at the top of the page, also a link that only changes
// the query (?id=, a step), unless the link keeps the scroll position (Interactive's isScrollKept); a page that changes
// only its own query without a link (a filter it writes in the address) keeps it too, and the browser's back and
// forward bring back where the page stood when it was left. The
// dashboard's layout makes the function (useCreatePageTransition) and hands it to the links through
// usePageMove; Interactive calls it when Next.js is about to navigate and the leave guard (useLeaveGuard)
// lets the move go.
// Why: only the page moves, and how it moves says where you went: to another module, to a page beside this one, or
// into a detail and back, where the row you tapped and the detail you see are one thing. The menu and the bars are
// never part of the picture, so they can be tapped throughout, and the new page is the real page, not a picture of
// it. Outside the dashboard there is no function, so the site's links navigate as they always did.
// Use: const { startPageTransition, finishPageUpdate } = useCreatePageTransition(map);

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef } from 'react';

import type { ViewerMap } from '@/lib/dashboardModules';
import { getPageTransition } from '@/lib/getPageTransition';
import type { PageTransition } from '@/lib/getPageTransition';

// The classes of other components that the transition looks for, each with the component that draws it: a class
// renamed there is renamed here too.
// MenuPanel: the menu of the tab bar.
const MENU_PANEL = '.menu-panel';
// DashboardPage: the page, its part on the page colour, what its white panel holds, and its loading shape.
const DASHBOARD_PAGE = '.dashboard-page';
const DASHBOARD_PAGE_HEAD = '.dashboard-page-head';
const DASHBOARD_PAGE_BODY = '.dashboard-page-body';
const DASHBOARD_PAGE_LOADING = '.dashboard-page-loading';
// DashboardPanel: the page's white panel.
const DASHBOARD_PANEL = '.dashboard-panel';
// DashboardHeader: the header of a page, a detail's too.
const DASHBOARD_HEADER = '.dashboard-header';
// DashboardShell: the frame's main, the one element that scrolls.
const DASHBOARD_SHELL_MAIN = '.dashboard-shell-main';

// Starts the move to `url` after a click on `link`, and says whether it took the move over: then the transition
// navigates, not the link.
export type StartPageTransition = (url: string, link: HTMLElement, isScrollKept: boolean) => boolean;

// The longest the screen may stand still for the next page. From the picture of the old page until React has drawn the
// new one, with its data when the cache holds it, the browser shows nothing new. After this time the transition is
// skipped: the old page stays on screen, live, which looks the same as its picture, and the new page appears with its
// wave once React has drawn it. So a page that is slow to draw (a long list, a route that has not loaded yet) loses its
// transition, instead of the screen standing still for up to half a second.
const UPDATE_TIMEOUT_MS = 150;

// A link in a dialog or a menu navigates without the transition: the browser draws the picture of the old page above
// everything, so the dialog or menu that closes would vanish under it. The menu of the tab bar (MenuPanel) is a menu
// too.
const OVERLAY_SELECTOR = `[role="dialog"], [role="menu"], ${MENU_PANEL}`;

// A face (Avatar, which draws its photo through Media) or a photo (Media).
const PICTURE_SELECTOR = '.avatar, .media:not(.avatar .media)';

// The highest a row or card may be, as a share of the window, to turn into a detail's header: a link around a whole
// large card leaves with the page instead.
const SUBJECT_MAX_SHARE = 0.4;

// What a move into or out of a detail is about, on one of its two pages: the row or card of the link to the detail, or
// the detail's header; and its face or photo, which flies on its own.
type PageTransitionSubject = {
	box: HTMLElement;
	picture?: HTMLElement;
};

// The picture a subject is marked for: of the page that leaves ('old') or of the page that comes ('new').
type PageTransitionPhase = 'old' | 'new';

// Whether a move gets the transition: not when it stays on its page, under "reduce motion", in a browser without view
// transitions (it then shows the new page at once, with its wave), from a link in a dialog or a menu, or while the
// menu of the tab bar is open: a tab or the bell beside it leads away too, and the old page's picture would cover the
// menu.
const isTransitionShown = (kind: PageTransition, link: HTMLElement): boolean => {
	const isMotionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	const isMenuOpen = document.querySelector(MENU_PANEL) !== null;

	return kind !== 'none' && !isMotionReduced && 'startViewTransition' in document && !link.closest(OVERLAY_SELECTOR) && !isMenuOpen;
};

// The part of an element of the page that the frame's main shows, as the clip of the element's picture when it leaves.
// A picture is never cut off by a parent that scrolls, so without it the whole page, which scrolls inside the main,
// would show over the bar at the top on a phone and a tablet, and above and below the screen.
const getClipInMain = (element: Element, main: Element): string => {
	const elementBox = element.getBoundingClientRect();
	const mainBox = main.getBoundingClientRect();

	return `inset(${mainBox.top - elementBox.top}px ${elementBox.right - mainBox.right}px ${elementBox.bottom - mainBox.bottom}px ${mainBox.left - elementBox.left}px)`;
};

// Gets the page on screen ready for its picture, and its part on the page colour (its header, and under a 'hero' header
// what the page puts there, above its white panel), which leaves as a picture of its own. To a page beside it in the
// same module only what the white panel holds leaves, as the panel stays where it is; on any other move the panel
// leaves with it, since the new page's header, of another height, puts its panel higher or lower (DashboardPage.scss).
// The kind stays on <html> until the next navigation, because the new page's wave reads it, and taking it off while
// the wave still runs would make the wave jump. The phase "old" names the page for the picture that leaves; the update
// turns it into "new" once the picture is taken.
const markOldPage = (kind: PageTransition) => {
	const root = document.documentElement;
	const isBeside = kind === 'forward' || kind === 'back';
	const page = document.querySelector(isBeside ? DASHBOARD_PAGE_BODY : `${DASHBOARD_PAGE} > ${DASHBOARD_PANEL}`);
	const head = document.querySelector(DASHBOARD_PAGE_HEAD);
	const main = page?.closest(DASHBOARD_SHELL_MAIN);

	if (page && main) {
		root.style.setProperty('--dashboard-page-clip', getClipInMain(page, main));
	}

	if (head && main) {
		root.style.setProperty('--dashboard-page-head-clip', getClipInMain(head, main));
	}

	root.dataset.pageTransition = kind;
	root.dataset.pageTransitionPhase = 'old';
};

// The row or card a link opens. A link stretched over its row or card, as the titles of DataTable, EventList and the
// cards are (the mixin stretched-link: an absolutely placed ::after over the nearest placed ancestor), stands for that
// box; any other link is the row itself, as in MessageList.
const getLinkBox = (link: HTMLElement): HTMLElement => {
	if (window.getComputedStyle(link, '::after').position !== 'absolute') {
		return link;
	}

	let box: HTMLElement | null = link;

	while (box && window.getComputedStyle(box).position === 'static') {
		box = box.parentElement;
	}

	return box ?? link;
};

// Whether a box shows whole, inside the window and inside the frame's main, which scrolls. Its picture is never cut off
// by the main, so a box scrolled partly out of it would show over the bar at the top.
const isShownWhole = (box: HTMLElement): boolean => {
	const main = box.closest(DASHBOARD_SHELL_MAIN);

	if (!main) {
		return false;
	}

	const boxRect = box.getBoundingClientRect();
	const mainRect = main.getBoundingClientRect();

	return boxRect.top >= Math.max(mainRect.top, 0) && boxRect.bottom <= Math.min(mainRect.bottom, window.innerHeight);
};

const isRowSized = (box: HTMLElement): boolean => box.getBoundingClientRect().height <= window.innerHeight * SUBJECT_MAX_SHARE;

// The subject in a box, with its face or photo when it shows exactly one: a row with several faces has none that stands
// for it.
const getSubject = (box: HTMLElement): PageTransitionSubject => {
	const pictures = [...box.querySelectorAll<HTMLElement>(PICTURE_SELECTOR)].filter((picture) => picture.checkVisibility());

	return {
		box,
		picture: pictures.length === 1 ? pictures[0] : undefined,
	};
};

// The detail's header on the page on screen, when it shows whole.
const findHeaderSubject = (): PageTransitionSubject | undefined => {
	const header = document.querySelector<HTMLElement>(`${DASHBOARD_PAGE_HEAD} > ${DASHBOARD_HEADER}`);

	return header && isShownWhole(header) ? getSubject(header) : undefined;
};

// The address of a detail as a row links to it: without the part that is open (&deel=), since a list links to the
// detail itself.
const getDetailAddress = (url: URL): string => {
	const params = new URLSearchParams(url.search);

	params.delete('deel');

	return `${url.pathname}?${params.toString()}`;
};

// The row or card on the page on screen that links to the detail at `detailUrl` and shows whole.
const findRowSubject = (detailUrl: URL): PageTransitionSubject | undefined => {
	const address = getDetailAddress(detailUrl);
	const links = [...document.querySelectorAll<HTMLAnchorElement>(`${DASHBOARD_PAGE} a[href]`)].filter((link) => getDetailAddress(new URL(link.href)) === address);
	const box = links.map(getLinkBox).find((candidate) => isShownWhole(candidate) && isRowSized(candidate));

	return box && getSubject(box);
};

// The subject on the page that leaves: into a detail, the row or card of the link that was tapped; out of one, the
// detail's header. None when it does not show whole, or the row is too high.
const findOldSubject = (kind: PageTransition, link: HTMLElement): PageTransitionSubject | undefined => {
	if (kind === 'shallower') {
		return findHeaderSubject();
	}

	if (kind !== 'deeper' || !link.closest(DASHBOARD_PAGE)) {
		return undefined;
	}

	const box = getLinkBox(link);

	return isShownWhole(box) && isRowSized(box) ? getSubject(box) : undefined;
};

// The subject on the page that came, once it is there: into a detail its header, out of one the row or card that
// links back into it. None while the page's data loads, when the header is not the detail's yet and a list has no
// rows: the row then fades with the page.
const findNewSubject = (kind: PageTransition, detailUrl: URL): PageTransitionSubject | undefined => {
	if (document.querySelector(`${DASHBOARD_PAGE} ${DASHBOARD_PAGE_LOADING}`)) {
		return undefined;
	}

	return kind === 'deeper' ? findHeaderSubject() : findRowSubject(detailUrl);
};

// Marks a subject and its picture for DashboardPage.scss, which names them only in the phase of the mark, so a mark
// left on the other page never names a second element at the same time (two elements with one name stop the
// transition).
const markSubject = (subject: PageTransitionSubject, phase: PageTransitionPhase) => {
	subject.box.dataset.pageTransitionSubject = phase;

	if (subject.picture) {
		subject.picture.dataset.pageTransitionPicture = phase;
	}
};

// Takes every mark off: those of the page that leaves once its picture is taken, and those of the new page once the
// transition has ended.
const clearSubjects = () => {
	document.querySelectorAll<HTMLElement>('[data-page-transition-subject], [data-page-transition-picture]').forEach((element) => {
		delete element.dataset.pageTransitionSubject;
		delete element.dataset.pageTransitionPicture;
	});
};

// Marks the subject on the new page that answers the one on the page that left, its picture only when that one had a
// picture too: a picture without a partner would stand at its final place, outside the header that is still growing.
const markNewSubject = (kind: PageTransition, detailUrl: URL, hasPicture: boolean) => {
	const subject = findNewSubject(kind, detailUrl);

	if (!subject) {
		return;
	}

	markSubject({
		box: subject.box,
		picture: hasPicture ? subject.picture : undefined,
	}, 'new');
};

// Marks the subject of the page that leaves, for its picture, and returns how to mark the subject on the new page that
// answers it once that page is there; nothing when the leaving page has no subject. Marks an earlier quick click left go
// first, so there is never more than one subject in a phase.
const markOldSubject = (kind: PageTransition, link: HTMLElement, detailUrl: URL): (() => void) | undefined => {
	clearSubjects();

	const oldSubject = findOldSubject(kind, link);

	if (!oldSubject) {
		return undefined;
	}

	markSubject(oldSubject, 'old');

	return () => markNewSubject(kind, detailUrl, oldSubject.picture !== undefined);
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
	// Whether a link started the move under way, and whether it keeps the scroll position (Interactive's isScrollKept),
	// so the new page does not start at its top; and the path of the page on screen before it.
	const isLinkMove = useRef(false);
	const isMoveScrollKept = useRef(false);
	const lastPathname = useRef<string>(undefined);
	// Whether the move under way is the browser's back or forward, and where the frame's main stood on each address of
	// this visit when it was left, so such a move brings the page back to where it was.
	const isHistoryMove = useRef(false);
	const scrollPositions = useRef(new Map<string, number>());

	// The browser's back and forward fire popstate before Next.js draws the page they lead to. The frame's main is the
	// one element that scrolls, and scroll events do not bubble, so its position is read while it scrolls, in the capture
	// phase.
	useEffect(() => {
		const handlePopState = () => {
			isHistoryMove.current = true;
		};
		const handleScroll = (event: Event) => {
			if (event.target instanceof Element && event.target.matches(DASHBOARD_SHELL_MAIN)) {
				scrollPositions.current.set(`${window.location.pathname}${window.location.search}`, event.target.scrollTop);
			}
		};

		window.addEventListener('popstate', handlePopState);
		document.addEventListener('scroll', handleScroll, {
			capture: true,
			passive: true,
		});

		return () => {
			window.removeEventListener('popstate', handlePopState);
			document.removeEventListener('scroll', handleScroll, { capture: true });
		};
	}, []);

	// The update of a transition, which the browser calls once it has the picture of the old page, and until whose
	// promise resolves it keeps the screen as it is. Next.js navigates only now, so the new page can never be drawn
	// before the picture is taken. The promise resolves once the new address is on screen, or after UPDATE_TIMEOUT_MS,
	// when the transition is skipped: the old page then shows again as it was, and the new one appears once it is
	// there, as after a navigation without a transition. Before it goes on, the subject of the new page is marked
	// (markNewPageSubject), so the browser takes it in the picture of the new page.
	const showNewPage = useCallback((
		url: string,
		isScrollKept: boolean,
		skip: () => void,
		markNewPageSubject?: () => void,
	) => new Promise<void>((resolve) => {
		// A second click before the first page is there lets the first transition's wait end at once.
		resolvePendingUpdate.current?.();
		// The picture of the old page is taken, so its subject's marks go, and so do any a skipped transition left.
		clearSubjects();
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
			markNewPageSubject?.();
			endWait();
		};
		router.push(url, { scroll: !isScrollKept });
	}), [router]);

	const startPageTransition = useCallback<StartPageTransition>((url, link, isScrollKept) => {
		isLinkMove.current = true;
		isMoveScrollKept.current = isScrollKept;

		const from = new URL(window.location.href);
		const to = new URL(url, from);
		const kind = map ? getPageTransition([...map.modules, map.ownModule], from, to) : 'none';

		if (!isTransitionShown(kind, link)) {
			return false;
		}

		markOldPage(kind);

		// The detail of the move: the page the link opens on the way in, the page on screen on the way out.
		const detailUrl = kind === 'shallower' ? from : to;
		const markNewPageSubject = markOldSubject(kind, link, detailUrl);
		const transition = document.startViewTransition(() => showNewPage(
			url,
			isScrollKept,
			() => transition.skipTransition(),
			markNewPageSubject,
		));

		currentTransition.current = transition;
		// A skipped transition (the timeout, or a second click) rejects `ready`; nothing waits for it.
		transition.ready.catch(() => undefined);
		transition.finished.finally(() => {
			if (currentTransition.current === transition) {
				delete document.documentElement.dataset.pageTransitionPhase;
				document.documentElement.style.removeProperty('--dashboard-page-clip');
				document.documentElement.style.removeProperty('--dashboard-page-head-clip');
				clearSubjects();
			}
		});

		return true;
	}, [map, showNewPage]);

	// Puts the new page at the top of the frame's main, which scrolls, or keeps or brings back its place (see the header
	// of this file): Next.js scrolls only the window and an element it finds in view, and so leaves the main where the
	// page before it was. A transition that waits for the new page goes on. After a navigation that no transition
	// started (the browser's back button, the search, a page that sends you on after a save), the new page enters as it
	// always does, so the kind of an earlier move goes.
	const finishPageUpdate = useCallback(() => {
		const main = document.querySelector(DASHBOARD_SHELL_MAIN);
		const { pathname, search } = window.location;
		const isQueryOnly = pathname === lastPathname.current;
		// A link says itself whether it keeps the place; a move without one keeps it when it changes only the query.
		const isToTop = isLinkMove.current ? !isMoveScrollKept.current : !isQueryOnly;

		if (isHistoryMove.current) {
			main?.scrollTo({ top: scrollPositions.current.get(`${pathname}${search}`) ?? 0 });
		} else if (isToTop) {
			main?.scrollTo({ top: 0 });
		}

		lastPathname.current = pathname;
		isHistoryMove.current = false;
		isLinkMove.current = false;
		isMoveScrollKept.current = false;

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
