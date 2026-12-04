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
import { classNames } from '@/lib/classNames';
import {
	NOTIFICATIONS_URL,
	OWN_PAGE_URLS,
	RANK_LABELS,
	isClosedToViewer,
	buildViewerMap,
	getSearchablePages,
} from '@/lib/dashboardModules';
import type { Access, DashboardModule, ModuleKey, ViewerMap } from '@/lib/dashboardModules';
import { getSupabase } from '@/lib/supabase';
import Alert from '@/materials/basics/Alert/Alert';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Notification, { notify } from '@/materials/components/Notification/Notification';
import DashboardMenu from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import type { DashboardMember } from '@/materials/dashboard/DashboardMenu/DashboardMenu';
import DashboardSearch from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import type { SearchResult } from '@/materials/dashboard/DashboardSearch/DashboardSearch';
import EmptyState from '@/materials/dashboard/EmptyState/EmptyState';
import InlineError from '@/materials/dashboard/InlineError/InlineError';
import NotificationList from '@/materials/dashboard/NotificationList/NotificationList';
import type { NotificationListItem } from '@/materials/dashboard/NotificationList/NotificationList';
import type { Database } from '@/types/database.types';

import { getStartOfWeek } from './getStartOfWeek';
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

type InternalRole = Database['public']['Enums']['internal_role'];

// What the layout has loaded: nothing yet, the member and their map, or a failure.
type LoadState =
	| { status: 'loading' }
	| { status: 'failed' }
	| { status: 'ready'; member: DashboardMember; map: ViewerMap };

// The internal roles as the menu writes them after the rank under the member's name ("Yakuza · penningmeester").
const INTERNAL_ROLE_LABELS: Record<InternalRole, string> = {
	editor: 'redacteur',
	treasurer: 'penningmeester',
	web_developer: 'web-developer',
};

// Loads who is signed in and what they may open: their members row, their internal roles and my_access(), the
// access per module that the database works out from their rank and roles. Returns undefined without a session.
const loadDashboard = async (): Promise<LoadState | undefined> => {
	const supabase = getSupabase();
	const { data: { session } } = await supabase.auth.getSession();

	if (!session) {
		return undefined;
	}

	const [memberResult, accessResult] = await Promise.all([
		supabase
			.from('members')
			.select('id, display_name, discord_name, discord_avatar_url, rank')
			.eq('auth_user_id', session.user.id)
			.single(),
		supabase.rpc('my_access'),
	]);

	if (memberResult.error || accessResult.error) {
		return { status: 'failed' };
	}

	const rolesResult = await supabase
		.from('member_internal_roles')
		.select('internal_role')
		.eq('member_id', memberResult.data.id);

	if (rolesResult.error) {
		return { status: 'failed' };
	}

	const row = memberResult.data;
	const name = row.display_name ?? row.discord_name;
	const roles = rolesResult.data.map((role) => INTERNAL_ROLE_LABELS[role.internal_role]);
	const access = Object.fromEntries(accessResult.data.map((cell) => [cell.module, cell.access])) as Record<ModuleKey, Access>;

	return {
		status: 'ready',
		member: {
			name,
			role: [RANK_LABELS[row.rank], ...roles].join(' · '),
			avatarUrl: row.discord_avatar_url ?? undefined,
		},
		map: buildViewerMap({
			access,
			rank: row.rank,
		}),
	};
};

// How long after the last key the search asks the database.
const SEARCH_DELAY = 250;

// The count beside a page in the menu and in the tabs of a module: how much waits there.
// Events still being planned, declarations not handled yet, this week's tickets, the bans that stand, the forms not
// handled yet and the mail not read yet. Only for pages in the viewer's menu, and each is a count without rows, so RLS
// still decides what is counted. A count that fails is left out.
const loadMenuCounts = async (map: ViewerMap): Promise<Record<string, number>> => {
	const supabase = getSupabase();
	const inMenu = new Set(map.modules.flatMap((module) => module.pages ?? []).map((page) => page.url));
	const queries: Record<string, PromiseLike<{ count: number | null; error: unknown }>> = {
		'/dashboard/evenementen/concepten/': supabase.from('events').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'concept').gte('starts_at', new Date().toISOString()),
		'/dashboard/geld/declaraties/': supabase.from('expense_claims').select('id', {
			count: 'exact',
			head: true,
		}).eq('status', 'open'),
		'/dashboard/leden/tickets/': supabase.from('tickets').select('id', {
			count: 'exact',
			head: true,
		}).gte('closed_at', getStartOfWeek(new Date()).toISOString()),
		'/dashboard/leden/bans/': supabase.from('bans').select('id', {
			count: 'exact',
			head: true,
		}).is('lifted_at', null),
		'/dashboard/berichten/': supabase.from('form_messages').select('id', {
			count: 'exact',
			head: true,
		}).is('handled_at', null),
		// Mail that came in, is not opened yet and is still in the inbox (not archived).
		'/dashboard/berichten/mail/': supabase.from('mail_messages').select('id', {
			count: 'exact',
			head: true,
		}).eq('direction', 'in').is('read_at', null).is('archived_at', null),
	};
	const urls = Object.keys(queries).filter((url) => inMenu.has(url));
	const results = await Promise.all(urls.map((url) => queries[url]));
	const counts: Record<string, number> = {};

	urls.forEach((url, index) => {
		const result = results[index];

		if (result && !result.error && result.count) {
			counts[url] = result.count;
		}
	});

	return counts;
};

// The modules with the counts beside their pages.
const addPageCounts = (modules: DashboardModule[], counts: Record<string, number>): DashboardModule[] => modules.map((module) => ({
	...module,
	pages: module.pages?.map((page) => ({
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

// Without a session it sends you to /login/ with ?terug= (Dutch for "back"), so you return here after signing in. The
// bell opens your notifications in a panel beside the menu; on a phone it leads to the "Meldingen" page instead. On a
// phone, a page whose header has a bar of actions at the bottom shows that bar instead of the tab bar (layout.scss), so
// the two never stack. Without a network a banner says so.
const DashboardLayout = ({ children }: DashboardLayoutProps) => {
	const router = useRouter();
	const pathname = usePathname();
	const [state, setState] = useState<LoadState>({ status: 'loading' });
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
	// useCallback keeps these functions the same between renders, so the value pages read below stays the same too.
	const openSearch = useCallback(() => setIsSearchOpen(true), []);
	// An address a page asked the menu to mark (setMenuPath), kept with the page that asked, so it ends with that page.
	const [menuPlace, setMenuPlace] = useState<{ pathname: string; path: string }>();
	const setMenuPath = useCallback((path: string) => setMenuPlace({
		pathname,
		path,
	}), [pathname]);
	const menuPath = menuPlace?.pathname === pathname ? menuPlace.path : pathname;
	// Whether the page's header shows its bar of actions at the bottom of a phone (DashboardHeader says so).
	const [hasActionBar, setHasActionBar] = useState(false);
	// What every page gets from useDashboard(): the viewer's map with the counts beside the pages, so the tabs of a
	// module on a tablet and a phone show the same counts as the menu, and the search. useMemo keeps the same object
	// until the map or the counts change, so the pages that read it do not render again for nothing.
	const dashboard = useMemo<DashboardValue | undefined>(() => {
		if (!readyMap) {
			return undefined;
		}

		return {
			...readyMap,
			modules: addPageCounts(readyMap.modules, counts),
			openSearch,
			setMenuPath,
			setHasActionBar,
		};
	}, [readyMap, counts, openSearch, setMenuPath]);

	const sendToLogin = useCallback(() => {
		const terug = `${window.location.pathname}${window.location.search}`;

		router.replace(`/login/?terug=${encodeURIComponent(terug)}`);
	}, [router]);

	// Shows what loadDashboard found, or sends you to sign in when there is no session.
	const showLoaded = useCallback((loaded: LoadState | undefined) => {
		if (!loaded) {
			sendToLogin();
			return;
		}

		setState(loaded);
	}, [sendToLogin]);

	useEffect(() => {
		loadDashboard().then(showLoaded);

		// Signing out, here or in another tab, leaves the dashboard.
		const { data: listener } = getSupabase().auth.onAuthStateChange((event) => {
			if (event === 'SIGNED_OUT') {
				sendToLogin();
			}
		});

		return () => listener.subscription.unsubscribe();
	}, [showLoaded, sendToLogin]);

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
		loadDashboard().then(showLoaded);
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
	const handleOpenCard = () => router.push(OWN_PAGE_URLS.card);
	const handleOpenDetails = () => router.push(OWN_PAGE_URLS.details);
	const handleOpenNotificationSettings = () => router.push(OWN_PAGE_URLS.notifications);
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
	const hasUnread = notifications?.some((item) => item.isNew) ?? false;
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

	return (
		<DashboardContext.Provider value={dashboard}>
			<div className={classNames('dashboard-shell', hasActionBar && 'has-action-bar')}>
				<DashboardMenu
					modules={dashboard.modules}
					ownModule={map.ownModule}
					member={member}
					currentPath={menuPath}
					help={map.help}
					memberMenu={[
						{
							label: 'Je kaart',
							icon: 'id-card',
							onClick: handleOpenCard,
						},
						{
							label: 'Gegevens',
							icon: 'user',
							onClick: handleOpenDetails,
						},
						{
							label: 'Meldingen',
							icon: 'bell',
							onClick: handleOpenNotificationSettings,
						},
						{
							label: 'Uitloggen',
							icon: 'logout',
							onClick: handleSignOut,
						},
					]}
					onOpenSearch={openSearch}
					onOpenNotifications={handleOpenNotifications}
					notificationsUrl={NOTIFICATIONS_URL}
					className="dashboard-shell-menu"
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
					{/* A page you may not open looks like one that does not exist: the dashboard does not tell you what is
					    behind it. (The database's RLS keeps the data closed either way; this only shapes the screen.) */}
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

			{/* The bell's panel, beside the menu. Not modal: the page stays usable, and a click beside the panel or Escape
			    closes it. */}
			<Dialog.Root
				open={isNotificationsOpen}
				modal={false}
				onOpenChange={setIsNotificationsOpen}
			>
				<Dialog.Portal>
					<Dialog.Popup
						className="dashboard-shell-notifications"
						data-colorset="white"
					>
						<div className="dashboard-shell-notifications-head">
							<Dialog.Title className="title is-h4">Meldingen</Dialog.Title>
							{hasUnread && (
								<Interactive
									onClick={handleMarkAllRead}
									className="dashboard-shell-notifications-read"
								>
									Alles gelezen
								</Interactive>
							)}
						</div>
						{hasNotificationsFailed && (
							<InlineError
								text="Je meldingen zijn niet geladen."
								onRetry={showNotifications}
							/>
						)}
						{notifications && (
							<NotificationList
								items={notifications}
								onItemOpen={handleOpenNotification}
								className="dashboard-shell-notifications-list"
							/>
						)}
						<Interactive
							url={OWN_PAGE_URLS.notifications}
							onClick={() => setIsNotificationsOpen(false)}
							className="dashboard-shell-notifications-settings"
						>
							<Icon name="sliders" />
							Wat je krijgt, in Jij › Meldingen
						</Interactive>
					</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>

			<Notification />

			<DashboardSearch
				open={isSearchOpen}
				items={searchResults}
				onQueryChange={setQuery}
				onOpenChange={setIsSearchOpen}
			/>
		</DashboardContext.Provider>
	);
};

export default DashboardLayout;
