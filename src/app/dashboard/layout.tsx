'use client';

// DashboardLayout is the frame around every page of the dashboard, at /dashboard/…: the menu with the modules you may
// open, the page in a white panel beside it, the search (⌘K) and the bell's notifications. As a Next.js layout it stays
// on screen while you move between dashboard pages, so your access is loaded only once.

// The stylesheet of the dashboard's own components, after the global styles the root layout loads.
import '@/materials/dashboard/dashboardStyles';

import { QueryClientProvider, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { createQueryClient } from '@/data/createQueryClient';
import { followSignOut, signOutEverywhere } from '@/data/me/session';
import { viewerQuery } from '@/data/me/viewer';
import type { LoadedViewer, OwnMember } from '@/data/me/viewer';
import { getCountsByUrl, menuCountQueries } from '@/data/menuCounts';
import { searchResultsQuery } from '@/data/search';
import { DashboardContext } from '@/hooks/useDashboard';
import type { DashboardValue } from '@/hooks/useDashboard';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { PagePrefetchContext } from '@/hooks/usePagePrefetch';
import {
	DASHBOARD_URL,
	isClosedToViewer,
	isFullScreenPage,
	getSearchablePages,
} from '@/lib/dashboardModules';
import type { DashboardModule, ViewerMap } from '@/lib/dashboardModules';
import { matchesSearch } from '@/lib/matchesSearch';
import Alert from '@/materials/basics/Alert/Alert';
import StatusBarFill from '@/materials/basics/StatusBarFill/StatusBarFill';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Notification from '@/materials/components/Notification/Notification';
import DashboardMenu from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import type { DashboardMember } from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import DashboardSearch from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import type { SearchResult } from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import NotificationsPanel from '@/materials/dashboard/notifications/NotificationsPanel/NotificationsPanel';

import './layout.scss';

type DashboardLayoutProps = {
	// The page that is open; Next.js passes it in.
	children: ReactNode;
};

// How long after the last key the search asks the database.
const SEARCH_DELAY = 250;

// The modules with the counts beside their pages.
const addPageCounts = (modules: DashboardModule[], counts: Record<string, number>): DashboardModule[] => modules.map((module) => ({
	...module,
	pages: module.pages.map((page) => ({
		...page,
		count: counts[page.url],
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

// The search (⌘K): the members, events and things to do that match, from the database a moment after the last key, so
// typing a name is one search, not one per letter; and the pages of the viewer's menu, matched without the database.
// What was typed stays while the search is closed, and it searches only while it is open.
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
	const matchingPages = getSearchablePages(map).filter((page) => matchesSearch([page.label], query));
	const searchResults: SearchResult[] = [
		...(query.trim() ? found.data ?? [] : []),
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
			items={searchResults}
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
	// The signed-in member, once they have loaded.
	readyOwn?: OwnMember;
	// Opens the search (⌘K).
	openSearch: () => void;
	// Tells the menu which page to mark.
	setMenuPath: (path: string) => void;
};

// What every page gets from useDashboard(), with the counts beside the pages in the menu; none before the viewer has
// loaded.
const useDashboardValue = ({
	readyMap,
	readyOwn,
	openSearch,
	setMenuPath,
}: DashboardValueSource) => {
	// The counts beside the pages in the menu. A save refreshes the count of its own page at once, and every count loads
	// again each minute (menuCounts.ts), so what changed elsewhere, such as a new mail, shows within a minute.
	const counts = useQueries({
		queries: readyMap ? menuCountQueries(readyMap) : [],
		combine: getCountsByUrl,
	});

	// What every page gets from useDashboard(): the viewer's map with the counts beside the pages, so the tabs of a
	// module on a tablet and a phone show the same counts as the menu, and the search. useMemo keeps the same object
	// until the map or the counts change, so the pages that read it do not render again for nothing.
	return useMemo<DashboardValue | undefined>(() => {
		if (!readyMap || !readyOwn) {
			return undefined;
		}

		return {
			...readyMap,
			own: readyOwn,
			modules: addPageCounts(readyMap.modules, counts),
			openSearch,
			setMenuPath,
		};
	}, [readyMap, readyOwn, counts, openSearch, setMenuPath]);
};

// Makes the function that fetches the data of a page ahead when a link to it is pointed at or gets the focus, which the
// links read through usePagePrefetch. It depends only on who is signed in, so it stays the same for the whole visit,
// and the links that read it do not render again when the counts change. The map of every page's query
// (src/data/pageQueries.ts) loads on the first ask, so the dashboard's first page does not wait for the data files of
// all the others.
const useCreatePagePrefetch = (readyMap?: ViewerMap, readyOwn?: OwnMember) => {
	const queryClient = useQueryClient();

	return useCallback((url: string) => {
		if (!readyMap || !readyOwn) {
			return;
		}

		import('@/data/pageQueries').then(({ prefetchPageQuery }) => prefetchPageQuery(queryClient, url, readyMap, readyOwn));
	}, [queryClient, readyMap, readyOwn]);
};

// Sends you to /login/ with ?terug= (Dutch for "back") without a session, and when you sign out here or in another tab,
// so you return here after signing in.
const useSessionCheck = (viewer: LoadedViewer | null | undefined) => {
	const router = useRouter();

	const sendToLogin = useCallback(() => {
		const returnPath = `${window.location.pathname}${window.location.search}`;

		router.replace(`/login/?terug=${encodeURIComponent(returnPath)}`);
	}, [router]);

	// Without a session there is nothing to show: the dashboard sends you to sign in.
	useEffect(() => {
		if (viewer === null) {
			sendToLogin();
		}
	}, [viewer, sendToLogin]);

	// Signing out, here or in another tab, leaves the dashboard.
	useEffect(() => {
		const { data: listener } = followSignOut(sendToLogin);

		return () => listener.subscription.unsubscribe();
	}, [sendToLogin]);
};

type ViewerLoadErrorProps = {
	// Called by "Opnieuw proberen".
	onRetry: () => void;
};

// The dashboard when who you are and what you may open did not load: the error in the white panel, with a retry.
const ViewerLoadError = ({ onRetry }: ViewerLoadErrorProps) => {
	return (
		<div className="dashboard-shell">
			<main
				className="dashboard-shell-panel"
				data-colorset="white"
			>
				<InlineError
					text="Je gegevens zijn niet geladen. Het dashboard kan pas open als we weten wat je mag."
					onRetry={onRetry}
				/>
			</main>
		</div>
	);
};

type DashboardProvidersProps = {
	// What every page gets from useDashboard().
	dashboard: DashboardValue;
	// Fetches the data of a page ahead (usePagePrefetch).
	prefetchPage: (url: string) => void;
	// The page, with the frame and the toasts around it.
	children: ReactNode;
};

// Hands every page the dashboard (useDashboard) and the way to fetch a page's data ahead (usePagePrefetch), around a
// page in the frame and around a tool that fills the screen alike.
const DashboardProviders = ({
	dashboard,
	prefetchPage,
	children,
}: DashboardProvidersProps) => {
	return (
		<DashboardContext.Provider value={dashboard}>
			<PagePrefetchContext.Provider value={prefetchPage}>
				{children}
			</PagePrefetchContext.Provider>
		</DashboardContext.Provider>
	);
};

type DashboardFrameProps = {
	// What every page gets from useDashboard(): the modules with their counts, the search and the help.
	dashboard: DashboardValue;
	// The signed-in member, at the foot of the menu.
	member: DashboardMember;
	// The address the menu marks.
	menuPath: string;
	// Whether the browser has a network; without one a banner says so.
	isOnline: boolean;
	// Whether the open page is closed to the viewer: then the panel says it does not exist.
	isClosed: boolean;
	// Called by the bell.
	onOpenNotifications: () => void;
	// The page that is open.
	children: ReactNode;
};

// The menu with the modules you may open, and the open page in the white panel beside it. On a phone the frame stands
// still and only the white panel scrolls, so the bar at the top and the menu at the bottom stay in place.
const DashboardFrame = ({
	dashboard,
	member,
	menuPath,
	isOnline,
	isClosed,
	onOpenNotifications,
	children,
}: DashboardFrameProps) => {
	const handleSignOut = () => signOutEverywhere();

	return (
		<div className="dashboard-shell">
			<StatusBarFill />
			<DashboardMenu
				modules={dashboard.modules}
				ownModule={dashboard.ownModule}
				member={member}
				currentPath={menuPath}
				help={dashboard.help}
				onSignOut={handleSignOut}
				onOpenSearch={dashboard.openSearch}
				onOpenNotifications={onOpenNotifications}
			/>

			<main
				className="dashboard-shell-panel"
				data-colorset="white"
			>
				{!isOnline && (
					<Alert
						variant="warning"
						value="Je bent offline. Je ziet wat al geladen was; opslaan lukt weer als je internet hebt."
					/>
				)}
				{isClosed && (
					<EmptyState
						size="page"
						amelia="peeking"
						title="Deze pagina bestaat niet"
						text="Amelia heeft overal gezocht, maar hier is niets. Mis je iets? Vraag het in #staff."
						action={{
							value: 'Naar Start',
							url: DASHBOARD_URL,
						}}
					/>
				)}
				{!isClosed && children}
			</main>
		</div>
	);
};

// Without a session it sends you to /login/ with ?terug= (Dutch for "back"), so you return here after signing in. The
// bell opens your notifications in a panel beside the menu; on a phone it leads to the "Meldingen" page instead.
// Without a network a banner says so.
const DashboardShell = ({ children }: DashboardLayoutProps) => {
	const pathname = usePathname();
	const loaded = useQuery(viewerQuery());
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
	const isOnline = useSyncExternalStore(subscribeToNetwork, isBrowserOnline, isOnlineWhileBuilding);
	const readyMap = loaded.data?.map;
	const readyOwn = loaded.data?.own;
	// useCallback keeps the function the same between renders, so the value pages read stays the same too.
	const openSearch = useCallback(() => setIsSearchOpen(true), []);
	const { menuPath, setMenuPath } = useMenuPath(pathname);
	const dashboard = useDashboardValue({
		readyMap,
		readyOwn,
		openSearch,
		setMenuPath,
	});
	const prefetchPage = useCreatePagePrefetch(readyMap, readyOwn);

	useSessionCheck(loaded.data);

	const handleOpenNotifications = () => setIsNotificationsOpen(true);

	// While "Opnieuw proberen" loads, the screen stays empty, as on the first load.
	if (loaded.isError && !loaded.isFetching) {
		return <ViewerLoadError onRetry={() => loaded.refetch()} />;
	}

	// Still loading, or on the way to sign in. (Once the data is there, dashboard is set in the same render; the check
	// also tells TypeScript.)
	if (!loaded.data || !dashboard) {
		return <div className="dashboard-shell" />;
	}

	const { member, map } = loaded.data;
	const isClosed = isClosedToViewer(map, pathname);

	// A tool for the stand or the podium (Anime Pictionary) fills the screen and draws its own bar, so the layout gives it
	// only the dashboard's context and the toasts, once the session and the access are known. Closed to the viewer, it
	// stays in the frame and says it does not exist.
	if (isFullScreenPage(pathname) && !isClosed) {
		return (
			<DashboardProviders
				dashboard={dashboard}
				prefetchPage={prefetchPage}
			>
				{children}
				<Notification />
			</DashboardProviders>
		);
	}

	return (
		<DashboardProviders
			dashboard={dashboard}
			prefetchPage={prefetchPage}
		>
			<DashboardFrame
				dashboard={dashboard}
				member={member}
				menuPath={menuPath}
				isOnline={isOnline}
				isClosed={isClosed}
				onOpenNotifications={handleOpenNotifications}
			>
				{children}
			</DashboardFrame>

			<NotificationsPanel
				open={isNotificationsOpen}
				onOpenChange={setIsNotificationsOpen}
			/>

			<Notification />

			<SearchDialog
				map={map}
				open={isSearchOpen}
				onOpenChange={setIsSearchOpen}
			/>
		</DashboardProviders>
	);
};

// One cache (TanStack Query) for the data of every dashboard page, around the frame, so a page you come back to shows
// what it loaded before at once. It lives as long as the layout: signing out leaves the dashboard, and the cache with it.
// That is why it is a cache of its own inside the root layout's (QueryCacheProvider), which lasts the whole visit.
const DashboardLayout = ({ children }: DashboardLayoutProps) => {
	// useState keeps the same cache when the layout renders again.
	const [queryClient] = useState(createQueryClient);

	return (
		<QueryClientProvider client={queryClient}>
			<DashboardShell>
				{children}
			</DashboardShell>
		</QueryClientProvider>
	);
};

export default DashboardLayout;
