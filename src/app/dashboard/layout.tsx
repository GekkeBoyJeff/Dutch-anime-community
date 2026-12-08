'use client';

// 'use client' makes this layout also run in the browser: the session lives there, and the site is a static export
// without a server.

// The stylesheet of the dashboard's own components, after the global styles the root layout loads.
import '@/materials/dashboard/dashboardStyles';

import { Dialog } from '@base-ui/react/dialog';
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
import Notification, { notify } from '@/materials/components/Notification/Notification';
import DashboardMenu from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import DashboardSearch from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import type { SearchResult } from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import NotificationList from '@/materials/dashboard/NotificationList/NotificationList';
import type { NotificationListItem } from '@/materials/dashboard/NotificationList/NotificationList';

import { loadDashboard } from './loadDashboard';
import type { LoadedDashboard } from './loadDashboard';
import { loadMenuCounts } from './loadMenuCounts';
import { loadNotifications } from './loadNotifications';
import { loadSearchResults } from './loadSearchResults';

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
	// The member's notifications; undefined while they load.
	items?: NotificationListItem[];
	// Whether loading them failed: the panel then offers to try again.
	hasFailed: boolean;
	// Called with the new state when the panel opens or closes.
	onOpenChange: (open: boolean) => void;
	// Loads the notifications again, after a failure.
	onRetry: () => void;
	// Called with the id of the notification that is opened.
	onItemOpen: (id: number) => void;
	// Marks every notification as read, from "Alles gelezen".
	onMarkAllRead: () => void;
};

// The bell's panel beside the menu: the member's notifications, "Alles gelezen" while some are new, and the way to
// what they get in "Jij › Meldingen".
const NotificationsPanel = ({
	open,
	items,
	hasFailed,
	onOpenChange,
	onRetry,
	onItemOpen,
	onMarkAllRead,
}: NotificationsPanelProps) => {
	const hasUnread = items?.some((item) => item.isNew) ?? false;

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
								onClick={onMarkAllRead}
							/>
						)}
					</div>
					{hasFailed && (
						<InlineError
							text="Je meldingen zijn niet geladen."
							onRetry={onRetry}
						/>
					)}
					{items && (
						<NotificationList
							items={items}
							onItemOpen={onItemOpen}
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
const DashboardLayout = ({ children }: DashboardLayoutProps) => {
	const router = useRouter();
	const pathname = usePathname();
	const [state, setState] = useState<DashboardLoadState>({ status: 'loading' });
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [query, setQuery] = useState('');
	// The counts beside the pages in the menu, loaded again on every page, so a handled declaration leaves the count.
	const [counts, setCounts] = useState<Record<string, number>>({});
	// The members, events and things to do that match the search; the pages are matched below, without the database.
	const [found, setFound] = useState<SearchResult[]>([]);
	const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
	// The notifications in the panel, loaded each time it opens; undefined while they load.
	const [notifications, setNotifications] = useState<NotificationListItem[]>();
	const [hasNotificationsFailed, setHasNotificationsFailed] = useState(false);
	const isOnline = useSyncExternalStore(subscribeToNetwork, isBrowserOnline, isOnlineWhileBuilding);
	const readyMap = state.status === 'ready' ? state.map : undefined;
	const readyOwn = state.status === 'ready' ? state.own : undefined;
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

	useEffect(() => {
		if (!readyMap) {
			return;
		}

		loadMenuCounts(readyMap).then(setCounts).catch(() => setCounts({}));
	}, [readyMap, pathname]);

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
	const showNotifications = () => {
		setNotifications(undefined);
		setHasNotificationsFailed(false);
		loadNotifications().then(setNotifications).catch(() => setHasNotificationsFailed(true));
	};
	const handleOpenNotifications = () => {
		setIsNotificationsOpen(true);
		showNotifications();
	};
	// Opening a notification leads away, so the panel closes; it also counts as read.
	const handleOpenNotification = async (id: number) => {
		setIsNotificationsOpen(false);

		const { error } = await getSupabase()
			.from('notifications')
			.update({ read_at: new Date().toISOString() })
			.eq('id', id)
			.is('read_at', null);

		if (error) {
			notify({
				type: 'error',
				title: 'Deze melding staat nog op ongelezen.',
			});
		}
	};
	const handleMarkAllRead = async () => {
		// Without a filter on the member: RLS lets a member change only their own notifications, and the column grant
		// only read_at.
		const { error } = await getSupabase()
			.from('notifications')
			.update({ read_at: new Date().toISOString() })
			.is('read_at', null);

		if (error) {
			notify({
				type: 'error',
				title: 'Je meldingen staan nog op ongelezen. Probeer het opnieuw.',
			});
			return;
		}

		setNotifications((current) => current?.map((item) => ({
			...item,
			isNew: false,
		})));
	};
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
				items={notifications}
				hasFailed={hasNotificationsFailed}
				onOpenChange={setIsNotificationsOpen}
				onRetry={showNotifications}
				onItemOpen={handleOpenNotification}
				onMarkAllRead={handleMarkAllRead}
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

export default DashboardLayout;
