'use client';

// DashboardLayout holds every page of the dashboard, at /dashboard/…: it loads who you are and what you may open, sends
// you to sign in without a session, and puts the page in the dashboard's frame (DashboardShell), with the search (⌘K),
// the bell's notifications (for a member their own card instead), the transition from one page to the next
// (usePageTransition) and the question before a page with unsaved changes is left (useLeaveGuard). As a Next.js layout
// it stays on screen while you move between dashboard pages, so your access is loaded only once. It opens with the data
// it showed last time on this device (src/data/dashboardCache.ts) and loads it again behind it. The installed app opens it
// under a splash screen (OpeningSplash).

// The stylesheet of the dashboard's own components, after the global styles the root layout loads.
import '@/design-system/dashboardStyles';

import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { createQueryClient } from '@/data/createQueryClient';
import { DASHBOARD_CACHE_OPTIONS, forgetDashboardCopy, KEPT_FOR, loadViewerAfterRestore } from '@/data/dashboardCache';
import { followSignOut, signOutEverywhere } from '@/data/session';
import { viewerQuery } from '@/data/viewer';
import type { LoadedViewer, OwnMember } from '@/data/viewer';
import { ButtonDefaultsContext } from '@/hooks/useButtonDefaults';
import { DashboardContext } from '@/hooks/useDashboard';
import type { DashboardValue } from '@/hooks/useDashboard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { LeaveGuardContext, useCreateLeaveGuard } from '@/hooks/useLeaveGuard';
import type { LeaveGuard } from '@/hooks/useLeaveGuard';
import { PagePrefetchContext } from '@/hooks/usePagePrefetch';
import { PageTransitionContext, useCreatePageTransition } from '@/hooks/usePageTransition';
import type { StartPageTransition } from '@/hooks/usePageTransition';
import { usePrefetchModules } from '@/hooks/usePrefetchModules';
import {
	isClosedToViewer,
	isFullScreenPage,
	getSearchablePages,
} from '@/lib/dashboardModules';
import type { DashboardModule, ViewerMap } from '@/lib/dashboardModules';
import { matchesSearch } from '@/lib/matchesSearch';
import { notify } from '@/lib/notify';
import Notification from '@/materials/components/Notification/Notification';
import DashboardShell, { DASHBOARD_BUTTONS, getPageButtons } from '@/materials/dashboard/DashboardShell/DashboardShell';
import DashboardSearch from '@/modules/dashboard/components/DashboardSearch/DashboardSearch';
import type { SearchResult } from '@/modules/dashboard/components/DashboardSearch/DashboardSearch';
import OpeningSplash from '@/modules/dashboard/components/SplashScreen/OpeningSplash';
import type { MenuCounts } from '@/modules/dashboard/data/menuCounts';
import { getMenuCounts, menuCountQueries } from '@/modules/dashboard/data/menuCounts';
import { searchResultsQuery } from '@/modules/dashboard/data/search';
import { getSearchKinds } from '@/modules/dashboard/lib/getSearchKinds';
import { ownCardQuery } from '@/modules/me/data/ownCard';
import CardViewer from '@/modules/members/components/CardViewer/CardViewer';
import type { MemberCardProps } from '@/modules/members/components/MemberCard/MemberCard';
import NotificationsPanel from '@/modules/notifications/components/NotificationsPanel/NotificationsPanel';

type DashboardLayoutProps = {
	// The page that is open; Next.js passes it in.
	children: ReactNode;
};

// How long after the last key the search asks the database.
const SEARCH_DELAY = 250;

// The modules with the counts beside their pages, and a dot on a module that holds a page counted as a dot.
const addMenuCounts = (modules: DashboardModule[], counts: MenuCounts): DashboardModule[] => modules.map((module) => ({
	...module,
	hasNews: module.pages.some((page) => counts.dots.includes(page.url)),
	pages: module.pages.map((page) => ({
		...page,
		count: counts.numbers[page.url],
	})),
}));

// Whether the browser has a network. useSyncExternalStore reads navigator.onLine and reads it again on every online and
// offline event; while the static export is built there is no browser, so it counts as online then.
const subscribeToNetwork = (onChange: () => void) => {
	window.addEventListener('online', onChange);
	window.addEventListener('offline', onChange);

	return () => {
		window.removeEventListener('online', onChange);
		window.removeEventListener('offline', onChange);
	};
};

const isBrowserOnline = () => navigator.onLine;

const isOnlineWhileBuilding = () => true;

type SearchDialogProps = {
	// The viewer's map: which modules the search may look in, and the pages it finds without the database.
	map: ViewerMap;
	open: boolean;
	onOpenChange: (open: boolean) => void;
};

// The search (⌘K): the members, events, cons and things to do that match, from the database a moment after the last
// key, so typing a name is one search, not one per letter; and the pages of the viewer's menu, matched without the
// database. What was typed stays while the search is closed, and it searches only while it is open.
const SearchDialog = ({
	map,
	open,
	onOpenChange,
}: SearchDialogProps) => {
	const [query, setQuery] = useState('');
	const search = useDebouncedValue(query, SEARCH_DELAY);
	const found = useQuery({
		...searchResultsQuery(search, map),
		enabled: open,
	});
	const hasQuery = query.trim() !== '';
	// What was typed is looked up once the last key has rested and its search has loaded; until then the search shows
	// that it is looking, never the results of the text typed before.
	const isSearching = hasQuery && (search !== query || found.isPending);
	const matchingPages = getSearchablePages(map).filter((page) => matchesSearch([page.label], query));
	const searchResults: SearchResult[] = [
		...(hasQuery && !isSearching ? found.data ?? [] : []),
		...matchingPages.map((page) => ({
			id: page.url,
			kind: 'page' as const,
			title: page.label,
			url: page.url,
			icon: page.icon,
		})),
	];

	return (
		<DashboardSearch
			open={open}
			value={query}
			kinds={getSearchKinds(map)}
			items={searchResults}
			isSearching={isSearching}
			onValueChange={setQuery}
			onOpenChange={onOpenChange}
		/>
	);
};

// The address the menu marks: the open page's own, or one the page asked for (setMenuPath) while it is open.
const useMenuPath = (pathname: string) => {
	// An address a page asked the menu to mark (setMenuPath), kept with the page that asked, so it ends with that page.
	const [menuPlace, setMenuPlace] = useState<{ pathname: string; path: string }>();
	const setMenuPath = useCallback((path: string) => setMenuPlace({
		pathname,
		path,
	}), [pathname]);
	const menuPath = menuPlace?.pathname === pathname ? menuPlace.path : pathname;

	return {
		menuPath,
		setMenuPath,
	};
};

type DashboardValueSource = {
	// The viewer's map of modules, once it has loaded.
	readyMap?: ViewerMap;
	// Whether the open page is a tool that fills the screen, without the menu.
	isFullScreen: boolean;
	// The signed-in member, once they have loaded.
	readyOwn?: OwnMember;
	// Opens the search (⌘K).
	openSearch: () => void;
	// Opens the member's own card on the full screen.
	openCard: () => void;
	// Tells the menu which page to mark.
	setMenuPath: (path: string) => void;
};

// What every page gets from useDashboard(), with the counts beside the pages in the menu; none before the viewer has
// loaded.
const useDashboardValue = ({
	readyMap,
	isFullScreen,
	readyOwn,
	openSearch,
	openCard,
	setMenuPath,
}: DashboardValueSource) => {
	// The counts beside the pages in the menu. A save refreshes the count of its own page at once, and every count loads
	// again each minute (menuCounts.ts), so what changed elsewhere, such as a new mail, shows within a minute. A tool
	// that fills the screen shows no menu, so it loads none: at a con every request goes over the venue's wifi.
	const counts = useQueries({
		queries: readyMap && !isFullScreen ? menuCountQueries(readyMap) : [],
		combine: getMenuCounts,
	});

	// What every page gets from useDashboard(): the viewer's map with the counts beside the pages, so the tabs of a
	// module on a tablet and a phone show the same counts as the menu, the search and the card. useMemo keeps the same
	// object until the map or the counts change, so the pages that read it do not render again for nothing.
	return useMemo<DashboardValue | undefined>(() => {
		if (!readyMap || !readyOwn) {
			return undefined;
		}

		return {
			...readyMap,
			own: readyOwn,
			modules: addMenuCounts(readyMap.modules, counts),
			openSearch,
			openCard,
			setMenuPath,
		};
	}, [readyMap, readyOwn, counts, openSearch, openCard, setMenuPath]);
};

// Makes the function that fetches the data of a page ahead when the pointer rests on a link to it, a finger touches it
// or it gets the focus, which the links read through usePagePrefetch; usePrefetchModules calls it too, for the first
// page of each module. It depends only on who is signed in, so it stays the same for the whole visit,
// and the links that read it do not render again when the counts change. The map of every page's query
// (src/modules/dashboard/data/pageQueries.ts) loads on the first ask, so the dashboard's first page does not wait for
// the data files of all the others.
const useCreatePagePrefetch = (readyMap?: ViewerMap, readyOwn?: OwnMember) => {
	const queryClient = useQueryClient();

	return useCallback((url: string) => {
		if (!readyMap || !readyOwn) {
			return;
		}

		import('@/modules/dashboard/data/pageQueries').then(({ prefetchPageQuery }) => prefetchPageQuery(queryClient, url, readyMap, readyOwn));
	}, [queryClient, readyMap, readyOwn]);
};

// Sends you to /login/ with ?terug= (Dutch for "back") without a session, and when you sign out here or in another tab,
// so you return here after signing in. The member's data leaves the device with them.
const useSessionCheck = (viewer: LoadedViewer | null | undefined) => {
	const router = useRouter();

	const leaveDashboard = useCallback(() => {
		const returnPath = `${window.location.pathname}${window.location.search}`;

		forgetDashboardCopy();
		router.replace(`/login/?terug=${encodeURIComponent(returnPath)}`);
	}, [router]);

	// Without a session there is nothing to show: the dashboard sends you to sign in.
	useEffect(() => {
		if (viewer === null) {
			leaveDashboard();
		}
	}, [viewer, leaveDashboard]);

	// Signing out, here or in another tab, leaves the dashboard.
	useEffect(() => {
		const { data: listener } = followSignOut(leaveDashboard);

		return () => listener.subscription.unsubscribe();
	}, [leaveDashboard]);
};

// The member's own card over the page, which the button in the bell's place opens for a member from any page, and
// "Kaart tonen" on "Jij" (useDashboard's openCard): the card Jij and Start show (ownCardQuery), on the full screen. What
// the cache holds shows at once, and loads again behind it when it is old; without it the card loads first, and a toast
// says when that fails. The view keeps the card it opened with.
const useOwnCardViewer = (own?: OwnMember) => {
	const queryClient = useQueryClient();
	const [card, setCard] = useState<MemberCardProps>();
	const [isOpen, setIsOpen] = useState(false);

	// useCallback keeps the function the same between renders, so the value pages read (useDashboard) stays the same too.
	const open = useCallback(async () => {
		if (!own) {
			return;
		}

		try {
			const loaded = await queryClient.ensureQueryData({
				...ownCardQuery(own),
				revalidateIfStale: true,
			});

			setCard(loaded.card);
			setIsOpen(true);
		} catch {
			notify({
				type: 'error',
				title: 'Je kaart is niet geladen. Probeer het opnieuw.',
			});
		}
	}, [own, queryClient]);

	return {
		card,
		isOpen,
		open,
		setIsOpen,
	};
};

type DashboardProvidersProps = {
	// What every page gets from useDashboard().
	dashboard: DashboardValue;
	// Fetches the data of a page ahead (usePagePrefetch).
	prefetchPage: (url: string) => void;
	// Opens a page with the page transition (usePageTransition).
	startPageTransition: StartPageTransition;
	// The guard a page with unsaved changes turns on, which every link asks before it moves (useLeaveGuard).
	leaveGuard: LeaveGuard;
	// The page, with the frame and the toasts around it.
	children: ReactNode;
};

// Hands every page the dashboard (useDashboard), the way to fetch a page's data ahead (usePagePrefetch), the page
// transition (usePageTransition) and the leave guard (useLeaveGuard), around a page in the frame and around a tool that
// fills the screen alike.
const DashboardProviders = ({
	dashboard,
	prefetchPage,
	startPageTransition,
	leaveGuard,
	children,
}: DashboardProvidersProps) => {
	return (
		<DashboardContext.Provider value={dashboard}>
			<PagePrefetchContext.Provider value={prefetchPage}>
				<PageTransitionContext.Provider value={startPageTransition}>
					<LeaveGuardContext.Provider value={leaveGuard}>
						{children}
					</LeaveGuardContext.Provider>
				</PageTransitionContext.Provider>
			</PagePrefetchContext.Provider>
		</DashboardContext.Provider>
	);
};

type PageCommitProps = {
	// Called each time a new address is on screen.
	onCommit: () => void;
};

// Tells the page transition that a new address is on screen, its query (?id=) included. It stands after the frame:
// React runs the layout effects of a later sibling after those of the frame's page, where Next.js scrolls the new page
// to its top, so the browser sees the new page where it will stay. It is drawn only once the dashboard knows who you
// are, in the browser, so the static build never reads the query and needs no <Suspense> around it.
const PageCommit = ({ onCommit }: PageCommitProps) => {
	const pathname = usePathname();
	const search = useSearchParams().toString();

	useLayoutEffect(() => {
		onCommit();
	}, [pathname, search, onCommit]);

	return null;
};

// The dashboard around the open page: the frame in the state of the load of who you are (DashboardShell), or a
// full-screen tool on its own, with the search, the bell's panel (for a member their card) and the toasts beside it.
const SignedInDashboard = ({ children }: DashboardLayoutProps) => {
	const pathname = usePathname();
	const loaded = useQuery(viewerQuery());
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
	const isOnline = useSyncExternalStore(subscribeToNetwork, isBrowserOnline, isOnlineWhileBuilding);
	const readyMap = loaded.data?.map;
	const readyOwn = loaded.data?.own;
	const isClosed = readyMap !== undefined && isClosedToViewer(readyMap, pathname);
	// A tool for the stand or the podium (Anime Pictionary) fills the screen and draws its own bar; closed to the viewer,
	// it stays in the frame and says it does not exist.
	const isFullScreen = readyMap !== undefined && isFullScreenPage(pathname) && !isClosed;
	// useCallback keeps the function the same between renders, so the value pages read stays the same too.
	const openSearch = useCallback(() => setIsSearchOpen(true), []);
	const { menuPath, setMenuPath } = useMenuPath(pathname);
	const ownCardViewer = useOwnCardViewer(readyOwn);
	const dashboard = useDashboardValue({
		readyMap,
		isFullScreen,
		readyOwn,
		openSearch,
		openCard: ownCardViewer.open,
		setMenuPath,
	});
	const prefetchPage = useCreatePagePrefetch(readyMap, readyOwn);
	const { startPageTransition, finishPageUpdate } = useCreatePageTransition(readyMap);
	const leaveGuard = useCreateLeaveGuard();

	useSessionCheck(loaded.data);
	// A tool that fills the screen has no menu to open a module from, so nothing is fetched ahead while it is open.
	usePrefetchModules(isFullScreen ? undefined : readyMap, prefetchPage);

	const handleOpenNotifications = () => setIsNotificationsOpen(true);
	const handleSignOut = () => signOutEverywhere();

	// While "Opnieuw proberen" loads, the screen stays empty, as on the first load. Who you are from the device stays on
	// screen when loading them again behind it fails, as a page keeps its data.
	if (!loaded.data && loaded.isError && !loaded.isFetching) {
		return (
			<DashboardShell
				status="error"
				onRetry={() => loaded.refetch()}
			/>
		);
	}

	// Still loading, or on the way to sign in. (Once the data is there, dashboard is set in the same render; the check
	// also tells TypeScript.)
	if (!loaded.data || !dashboard) {
		return <DashboardShell status="pending" />;
	}

	const { member, map } = loaded.data;
	const pageButtons = getPageButtons([...dashboard.modules, dashboard.ownModule], menuPath);

	// A tool that fills the screen gets only the dashboard's context and the toasts, once the session and the access are
	// known.
	if (isFullScreen) {
		return (
			<DashboardProviders
				dashboard={dashboard}
				prefetchPage={prefetchPage}
				startPageTransition={startPageTransition}
				leaveGuard={leaveGuard}
			>
				{children}
				<Notification />
			</DashboardProviders>
		);
	}

	// The frame and what opens over it (the search, the bell's panel, the card, the toasts) take the dashboard's buttons
	// (DASHBOARD_BUTTONS), and the open page those of its module (getPageButtons); a full-screen tool, returned above,
	// keeps the site's.
	return (
		<DashboardProviders
			dashboard={dashboard}
			prefetchPage={prefetchPage}
			startPageTransition={startPageTransition}
			leaveGuard={leaveGuard}
		>
			<ButtonDefaultsContext.Provider value={DASHBOARD_BUTTONS}>
				<DashboardShell
					status="success"
					menu={{
						modules: dashboard.modules,
						ownModule: dashboard.ownModule,
						member,
						currentPath: menuPath,
						help: dashboard.help,
						hasNotificationList: dashboard.hasNotificationList,
						onSignOut: handleSignOut,
						onOpenSearch: dashboard.openSearch,
						onOpenNotifications: handleOpenNotifications,
						onOpenCard: dashboard.openCard,
					}}
					isOnline={isOnline}
					isClosed={isClosed}
				>
					<ButtonDefaultsContext.Provider value={pageButtons}>
						{children}
					</ButtonDefaultsContext.Provider>
				</DashboardShell>

				<PageCommit onCommit={finishPageUpdate} />

				<NotificationsPanel
					open={isNotificationsOpen}
					onOpenChange={setIsNotificationsOpen}
				/>

				{ownCardViewer.card && (
					<CardViewer
						open={ownCardViewer.isOpen}
						items={[{ card: ownCardViewer.card }]}
						canTurn
						onOpenChange={ownCardViewer.setIsOpen}
					/>
				)}

				<Notification />

				<SearchDialog
					map={map}
					open={isSearchOpen}
					onOpenChange={setIsSearchOpen}
				/>
			</ButtonDefaultsContext.Provider>
		</DashboardProviders>
	);
};

// One cache (TanStack Query) for the data of every dashboard page, around the frame, so a page you come back to shows
// what it loaded before at once. It lives as long as the layout: signing out leaves the dashboard, and the cache with it.
// That is why it is a cache of its own inside the root layout's (QueryCacheProvider), which lasts the whole visit.
// PersistQueryClientProvider first restores its copy on the device; until then every query waits, so the frame shows
// its loading shape as on a first load, and then the last-known data at once.
const DashboardLayout = ({ children }: DashboardLayoutProps) => {
	// useState keeps the same cache when the layout renders again.
	const [queryClient] = useState(() => createQueryClient(KEPT_FOR));

	return (
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={DASHBOARD_CACHE_OPTIONS}
			onSuccess={() => loadViewerAfterRestore(queryClient)}
		>
			<OpeningSplash>
				<SignedInDashboard>
					{children}
				</SignedInDashboard>
			</OpeningSplash>
		</PersistQueryClientProvider>
	);
};

export default DashboardLayout;
