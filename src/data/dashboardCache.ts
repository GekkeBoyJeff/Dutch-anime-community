// The dashboard's cache (TanStack Query) kept on the device, in the browser's IndexedDB: the app opens with the data it
// showed last time and loads it again behind it, instead of starting empty and waiting for the network. The copy
// belongs to the member who loaded it: it is written with their Auth user id and given back only to them, for at most a
// day, and only by the build that wrote it. It is removed as soon as their session ends.

import { hashKey } from '@tanstack/react-query';
import type { Query, QueryClient } from '@tanstack/react-query';
import type { PersistedClient, Persister, PersistQueryClientProviderProps } from '@tanstack/react-query-persist-client';
import { createStore, del, get, set } from 'idb-keyval';

import { getSession } from '@/data/session';
import { viewerQuery } from '@/data/viewer';
import { MILLISECONDS_PER_DAY } from '@/lib/durations';

// How long the copy lasts: an older one is thrown away instead of shown. The dashboard's cache keeps data no page shows
// as long, so a page restored from the copy is still there when it is opened (createQueryClient).
export const KEPT_FOR = MILLISECONDS_PER_DAY;

// A database of its own in IndexedDB, so forgetting the copy touches nothing else. It opens on the first read or write,
// in the browser; the build never reaches it.
const deviceStore = createStore('dac-dashboard-cache', 'copies');

// The device holds one copy, of the member signed in when it was written.
const COPY_KEY = 'dashboard';

type DashboardCopy = {
	// The Auth user id of the member whose data it is.
	userId: string;
	// The cache, as TanStack Query writes it.
	client: PersistedClient;
};

// The newest cache, waiting to be written once the page is hidden, and the Auth user id of the member the dashboard
// opened for (restoreClient), whose cache it is. A member who signs out on the site leaves no dashboard to forget it,
// so the id keeps their cache from being written for whoever signs in next.
let waitingClient: PersistedClient | undefined;
let waitingUserId: string | undefined;

// The Auth user id of the member signed in on this device; none without a session.
const getSignedInUserId = async () => {
	const { data } = await getSession();

	return data.session?.user.id;
};

// Writes the waiting cache, only while the member whose cache it is is still signed in. IndexedDB keeps what it is
// given as it is (a structured clone), so a Map in a page's data (the people of "Inhoud › Pagina’s") comes back a Map.
const writeWaitingClient = async () => {
	const client = waitingClient;
	const clientUserId = waitingUserId;

	waitingClient = undefined;

	// Nothing waits: Auth is not asked, so hiding the page costs nothing.
	if (!client) {
		return;
	}

	const userId = await getSignedInUserId();

	// Forgotten, signed out or signed in as someone else in the meantime: the cache is not theirs to keep.
	if (!userId || userId !== clientUserId) {
		return;
	}

	const copy: DashboardCopy = {
		userId,
		client,
	};

	await set(COPY_KEY, copy, deviceStore);
};

// Writes the waiting cache when the page is hidden: the app goes to the background, the screen locks, another tab
// opens, or the tab closes. Writing copies the whole cache on the main thread at once, which during use would make a
// page's entrance stutter; the copy is read only when the dashboard opens again, and leaving the app hides it first.
const writeWhenHidden = () => {
	if (document.visibilityState === 'hidden') {
		writeWaitingClient();
	}
};

const devicePersister: Persister = {
	// TanStack Query calls this on every change to the cache; it is written once the page is hidden.
	persistClient: (client) => {
		waitingClient = client;
	},
	// Only the member who wrote the copy gets it back. Another member's copy is not read, and their own first write
	// replaces it. A cache still waiting is written first, for its own member: the dashboard was left for the site and
	// opened again without the page being hidden in between, and that cache is newer than the copy. Restoring runs once
	// per opening, in the browser, so the listener that writes on hiding is added here (adding it again changes nothing).
	restoreClient: async () => {
		await writeWaitingClient();

		const [userId, copy] = await Promise.all([
			getSignedInUserId(),
			get<DashboardCopy>(COPY_KEY, deviceStore),
		]);

		waitingUserId = userId;
		document.addEventListener('visibilitychange', writeWhenHidden);

		if (!copy || copy.userId !== userId) {
			return undefined;
		}

		return copy.client;
	},
	removeClient: () => {
		waitingClient = undefined;
		waitingUserId = undefined;

		return del(COPY_KEY, deviceStore);
	},
};

const VIEWER_HASH = hashKey(viewerQuery().queryKey);

// Whether a query goes into the copy: it loaded, it is less than a day old, and it loads again by itself once it is
// old. A query that loads once per opening (staleTime 'static': the page editor, Anime Pictionary, "Nieuw voor jou" on
// Start) would never load again behind its copy, so it is left out; except who you are, which the frame waits for:
// loadViewerAfterRestore loads it again behind its copy.
const isKeptOnDevice = (query: Query) => {
	if (query.state.status !== 'success' || Date.now() - query.state.dataUpdatedAt > KEPT_FOR) {
		return false;
	}

	if (query.queryHash === VIEWER_HASH) {
		return true;
	}

	// The options the screen or the prefetch that loaded it gave, staleTime included.
	return !('staleTime' in query.options && query.options.staleTime === 'static');
};

// What the dashboard's layout gives PersistQueryClientProvider: where the copy is kept, how long it lasts, and what goes
// into it. A copy written by another build is thrown away (buster), because its data may have another shape; the build
// time comes from next.config.mjs. A save is never kept: its function lives in the page that started it.
export const DASHBOARD_CACHE_OPTIONS: PersistQueryClientProviderProps['persistOptions'] = {
	persister: devicePersister,
	maxAge: KEPT_FOR,
	buster: process.env.BUILD_TIME,
	dehydrateOptions: {
		shouldDehydrateQuery: isKeptOnDevice,
		shouldDehydrateMutation: () => false,
	},
};

// Loads who you are as soon as restoring is done, whether or not the copy held them: the layout loads them once per
// opening and never by itself after that (viewerQuery), so a restored copy would otherwise stay for the whole visit. A
// failed load shows through the layout's own query; without a session it loads null, and the layout sends you to sign
// in.
export const loadViewerAfterRestore = (queryClient: QueryClient) => {
	queryClient.query({
		...viewerQuery(),
		staleTime: 0,
	}).catch(() => undefined);
};

// Removes the copy from the device when the member's session ends: signing out here or in another tab, a session found
// gone (the dashboard's layout), and a deleted account (AccountDeletedPage). The cache in memory goes with the layout,
// and a cache still waiting is dropped with the member it belonged to, so it is never written.
export const forgetDashboardCopy = () => devicePersister.removeClient();
