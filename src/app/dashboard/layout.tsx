'use client';

// 'use client' makes this layout also run in the browser: the session lives there, and the site is a static export
// without a server.

// The stylesheet of the dashboard's own components, after the global styles the root layout loads.
import '@/materials/dashboard/dashboardStyles';

import { Dialog } from '@base-ui/react/dialog';
import { QueryClient, QueryClientProvider, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { DashboardContext } from '@/hooks/useDashboard';
import type { DashboardValue } from '@/hooks/useDashboard';
import {
	OWN_PAGE_URLS,
	isClosedToViewer,
	isFullScreenPage,
	getSearchablePages,
} from '@/lib/dashboardModules';
import type { DashboardModule } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import StatusBarFill from '@/materials/basics/StatusBarFill/StatusBarFill';
import Title from '@/materials/basics/Title/Title';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import Notification from '@/materials/components/Notification/Notification';
import DashboardMenu from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import DashboardSearch from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import type { SearchResult } from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import NotificationList from '@/materials/dashboard/NotificationList/NotificationList';

import { loadDashboard } from './_data/loadDashboard';
import type { LoadedDashboard } from './_data/loadDashboard';
import { getCountsByUrl, isMenuCountQuery, menuCountQueries } from './_data/loadMenuCounts';
import { notificationsQuery } from './_data/loadNotifications';
import { loadSearchResults } from './_data/loadSearchResults';
import { useMarkNotificationsRead } from './_data/useMarkNotificationsRead';

import './layout.scss';

// The frame around every page of the dashboard, at /dashboard/…: the menu with the modules you may open, the page in a
// white panel beside it, the search (⌘K) and the bell's notifications. As a Next.js layout it stays on screen while you
// move between dashboard pages, so your access is loaded only once.

type DashboardLayoutProps = {
	// The page that is open; Next.js passes it in.
	children: ReactNode;
};

// What the layout has loaded: nothing yet, the member and their map, or a failure.
type DashboardLoadState =
	| { status: 'loading' }
	| { status: 'failed' }
	| ({ status: 'ready' } & LoadedDashboard);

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

type NotificationsPanelProps = {
	// Whether the panel is open.
	open: boolean;
	// Called with the new state when the panel opens or closes.
	onOpenChange: (open: boolean) => void;
};

// The bell's panel beside the menu: the member's notifications, "Alles gelezen" while some are new, and the way to
// what they get in "Jij › Meldingen". It loads them once it opens; what was loaded before, here or on "Meldingen", shows
// at once.
const NotificationsPanel = ({
	open,
	onOpenChange,
}: NotificationsPanelProps) => {
	const notifications = useQuery({
		...notificationsQuery(),
		enabled: open,
	});
	const markRead = useMarkNotificationsRead();
	const items = notifications.data;
	const hasUnread = items?.some((item) => item.isNew) ?? false;

	// Opening a notification leads away, so the panel closes; it also counts as read.
	const handleItemOpen = (id: number) => {
		onOpenChange(false);
		markRead.mutate(id);
	};

	return (
		<Dialog.Root
			open={open}
			modal={false}
			onOpenChange={onOpenChange}
		>
			<Dialog.Portal>
				<Dialog.Popup
					className="dashboard-shell-notifications"
					data-colorset="white"
				>
					<div className="dashboard-shell-notifications-head">
						<Title
							value="Meldingen"
							size={4}
							element={Dialog.Title}
						/>
						{hasUnread && (
							<Interactive
								value="Alles gelezen"
								onClick={() => markRead.mutate(undefined)}
							/>
						)}
					</div>
					{items === undefined && notifications.isError && (
						<InlineError
							text="Je meldingen zijn niet geladen."
							onRetry={() => notifications.refetch()}
						/>
					)}
					{items && (
						<NotificationList
							items={items}
							onItemOpen={handleItemOpen}
						/>
					)}
					<Interactive
						url={OWN_PAGE_URLS.notifications}
						onClick={() => onOpenChange(false)}
					>
						<Icon name="sliders" />
						Wat je krijgt, in Jij › Meldingen
					</Interactive>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
};

// Without a session it sends you to /login/ with ?terug= (Dutch for "back"), so you return here after signing in. The
// bell opens your notifications in a panel beside the menu; on a phone it leads to the "Meldingen" page instead.
// Without a network a banner says so.
const DashboardShell = ({ children }: DashboardLayoutProps) => {
	const router = useRouter();
	const pathname = usePathname();
	const [state, setState] = useState<DashboardLoadState>({ status: 'loading' });
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [query, setQuery] = useState('');
	// The members, events and things to do that match the search; the pages are matched below, without the database.
	const [found, setFound] = useState<SearchResult[]>([]);
	const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
	const isOnline = useSyncExternalStore(subscribeToNetwork, isBrowserOnline, isOnlineWhileBuilding);
	const readyMap = state.status === 'ready' ? state.map : undefined;
	const readyOwn = state.status === 'ready' ? state.own : undefined;
	const queryClient = useQueryClient();
	// The counts beside the pages in the menu. A save refreshes the count of its own page at once; every other page
	// loads them all again (below), so what changed elsewhere, such as a new mail, shows there.
	const counts = useQueries({
		queries: readyMap ? menuCountQueries(readyMap) : [],
		combine: getCountsByUrl,
	});
	// useCallback keeps these functions the same between renders, so the value pages read below stays the same too.
	const openSearch = useCallback(() => setIsSearchOpen(true), []);
	// An address a page asked the menu to mark (setMenuPath), kept with the page that asked, so it ends with that page.
	const [menuPlace, setMenuPlace] = useState<{ pathname: string; path: string }>();
	const setMenuPath = useCallback((path: string) => setMenuPlace({
		pathname,
		path,
	}), [pathname]);
	const menuPath = menuPlace?.pathname === pathname ? menuPlace.path : pathname;
	// What every page gets from useDashboard(): the viewer's map with the counts beside the pages, so the tabs of a
	// module on a tablet and a phone show the same counts as the menu, and the search. useMemo keeps the same object
	// until the map or the counts change, so the pages that read it do not render again for nothing.
	const dashboard = useMemo<DashboardValue | undefined>(() => {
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

	const sendToLogin = useCallback(() => {
		const returnPath = `${window.location.pathname}${window.location.search}`;

		router.replace(`/login/?terug=${encodeURIComponent(returnPath)}`);
	}, [router]);

	// Loads who is signed in and shows it, or sends you to sign in when there is no session.
	const showDashboard = useCallback(() => {
		loadDashboard()
			.then((loaded) => {
				if (!loaded) {
					sendToLogin();
					return;
				}

				setState({
					status: 'ready',
					...loaded,
				});
			})
			.catch(() => setState({ status: 'failed' }));
	}, [sendToLogin]);

	useEffect(() => {
		showDashboard();

		// Signing out, here or in another tab, leaves the dashboard.
		const { data: listener } = getSupabase().auth.onAuthStateChange((event) => {
			if (event === 'SIGNED_OUT') {
				sendToLogin();
			}
		});

		return () => listener.subscription.unsubscribe();
	}, [showDashboard, sendToLogin]);

	// Another page loads the counts again.
	useEffect(() => {
		queryClient.invalidateQueries({ predicate: isMenuCountQuery });
	}, [queryClient, pathname]);

	// Searches a moment after the last key, so typing a name is one search, not one per letter.
	useEffect(() => {
		if (!readyMap) {
			return undefined;
		}

		const timer = setTimeout(() => {
			loadSearchResults(query, readyMap).then(setFound).catch(() => setFound([]));
		}, SEARCH_DELAY);

		return () => clearTimeout(timer);
	}, [readyMap, query]);

	const handleRetry = () => {
		setState({ status: 'loading' });
		showDashboard();
	};
	const handleOpenNotifications = () => setIsNotificationsOpen(true);
	const handleSignOut = () => getSupabase().auth.signOut();

	if (state.status === 'failed') {
		return (
			<div className="dashboard-shell">
				<main
					className="dashboard-shell-panel"
					data-colorset="white"
				>
					<InlineError
						text="Je gegevens zijn niet geladen. Het dashboard kan pas open als we weten wat je mag."
						onRetry={handleRetry}
					/>
				</main>
			</div>
		);
	}

	// Still loading. (Once the state is ready, dashboard is set in the same render; the check also tells TypeScript.)
	if (state.status === 'loading' || !dashboard) {
		return <div className="dashboard-shell" />;
	}

	const { member, map } = state;
	const isClosed = isClosedToViewer(map, pathname);
	const searchQuery = query.trim().toLowerCase();
	const matchingPages = getSearchablePages(map).filter((page) => page.label.toLowerCase().includes(searchQuery));
	const searchResults: SearchResult[] = [
		...(searchQuery ? found : []),
		...matchingPages.map((page) => ({
			id: page.url,
			kind: 'page' as const,
			title: page.label,
			url: page.url,
			icon: page.icon,
		})),
	];

	// A tool for the stand or the podium (Anime Pictionary) fills the screen and draws its own bar, so the layout gives it
	// only the dashboard's context and the toasts, once the session and the access are known. Closed to the viewer, it
	// stays in the frame and says it does not exist.
	if (isFullScreenPage(pathname) && !isClosed) {
		return (
			<DashboardContext.Provider value={dashboard}>
				{children}
				<Notification />
			</DashboardContext.Provider>
		);
	}

	// On a phone the frame stands still and only the white panel scrolls, so the bar at the top and the menu at the
	// bottom stay in place.
	return (
		<DashboardContext.Provider value={dashboard}>
			<div className="dashboard-shell">
				<StatusBarFill />
				<DashboardMenu
					modules={dashboard.modules}
					ownModule={dashboard.ownModule}
					member={member}
					currentPath={menuPath}
					help={dashboard.help}
					onSignOut={handleSignOut}
					onOpenSearch={openSearch}
					onOpenNotifications={handleOpenNotifications}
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
								url: '/dashboard/',
							}}
						/>
					)}
					{!isClosed && children}
				</main>
			</div>

			<NotificationsPanel
				open={isNotificationsOpen}
				onOpenChange={setIsNotificationsOpen}
			/>

			<Notification />

			<DashboardSearch
				open={isSearchOpen}
				value={query}
				items={searchResults}
				onValueChange={setQuery}
				onOpenChange={setIsSearchOpen}
			/>
		</DashboardContext.Provider>
	);
};

// How long loaded data counts as fresh: going back to a page within this time shows it without loading it again. A
// save loads its own data again at once, so this only delays what someone else changed in the meantime.
const FRESH_FOR = 30 * 1000;

// One cache (TanStack Query) for the data of every dashboard page, around the frame, so a page you come back to shows
// what it loaded before at once. It lives as long as the layout: signing out leaves the dashboard, and the cache with it.
const DashboardLayout = ({ children }: DashboardLayoutProps) => {
	// useState keeps the same cache when the layout renders again.
	const [queryClient] = useState(() => new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: FRESH_FOR,
				// A page shows "niet geladen" with its own retry at once, instead of trying three more times first.
				retry: false,
			},
		},
	}));

	return (
		<QueryClientProvider client={queryClient}>
			<DashboardShell>
				{children}
			</DashboardShell>
		</QueryClientProvider>
	);
};

export default DashboardLayout;
