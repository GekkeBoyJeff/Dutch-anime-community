/// <reference lib="webworker" />

import { CacheFirst, ExpirationPlugin, NetworkFirst, Serwist, type PrecacheEntry, type SerwistGlobalConfig } from 'serwist';

// The service worker: a script the browser runs beside the site, which can answer requests from a cache and show push
// notifications. It is what makes the site and the dashboard one installable app. @serwist/next bundles this file into
// public/sw.js on `npm run build` and registers it on every page.
//
// Two rules keep it from ever serving an old site:
// - Only files whose name changes with every build (/_next/static/…) and the icons (by content hash) are
//   precached. Pages are always asked from the network first; the cached copy is only for when there is
//   no connection.
// - A new build's worker takes over at once (skipWaiting + clientsClaim) and deletes every cache that is
//   not its own, including those an older worker left behind.

declare global {
	interface WorkerGlobalScope extends SerwistGlobalConfig {
		// The list of files to precache, filled in at build time.
		__SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
	}
}

declare const self: ServiceWorkerGlobalScope;

// What send-push (supabase/functions/send-push) puts in a push message.
type PushPayload = {
	title: string;
	body?: string | null;
	href?: string | null;
	tag?: string;
};

// Every cache this worker makes starts with this; anything else is from an older worker and is removed.
const CACHE_PREFIX = 'dac';

// Where a notification without its own link leads.
const DEFAULT_HREF = '/dashboard/';

// Where Anime Pictionary's data files are served.
const PICTIONARY_PATH = '/apps/pictionary/';

// Where the pictures of Anime Pictionary's hints are served: the image server of the Fandom wikis.
const WIKI_PICTURES_HOST = 'static.wikia.nocookie.net';

// How many of those pictures stay on the device; past that, the ones shown longest ago go.
const WIKI_PICTURES_MAX = 300;

const serwist = new Serwist({
	precacheEntries: self.__SW_MANIFEST,
	precacheOptions: {
		cacheName: `${CACHE_PREFIX}-precache`,
		cleanupOutdatedCaches: true,
	},
	skipWaiting: true,
	clientsClaim: true,
	navigationPreload: true,
	runtimeCaching: [
		{
			// Anime Pictionary's data files (public/apps/pictionary/): fresh from the network when it answers, otherwise
			// the copy from the last visit, without an expiry, so a failing wifi at the stand still serves the game.
			matcher: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith(PICTIONARY_PATH),
			handler: new NetworkFirst({
				cacheName: `${CACHE_PREFIX}-pictionary`,
			}),
		},
		{
			// The pictures of Anime Pictionary's hints, from the anime's wiki: kept the first time the game shows one, so
			// a failing wifi at the stand still shows a hint seen before; nothing is fetched ahead. A picture never
			// changes at its address, so the copy answers first. A picture asks without CORS and its answer cannot be
			// checked, so the worker asks with CORS (the wiki allows it) and keeps only a picture that arrived whole.
			matcher: ({ request, url }) => url.hostname === WIKI_PICTURES_HOST && request.destination === 'image',
			handler: new CacheFirst({
				cacheName: `${CACHE_PREFIX}-wiki-pictures`,
				plugins: [
					{
						requestWillFetch: async ({ request }) => new Request(request, {
							mode: 'cors',
							credentials: 'omit',
						}),
					},
					new ExpirationPlugin({
						maxEntries: WIKI_PICTURES_MAX,
						purgeOnQuotaError: true,
					}),
				],
			}),
		},
		{
			// Only GET requests to this site. Supabase and every other origin but the wiki's pictures always go to the
			// network, so no member data ever ends up in a cache. The first route that matches wins, so Pictionary's
			// files keep theirs.
			matcher: ({ sameOrigin }) => sameOrigin,
			handler: new NetworkFirst({
				cacheName: `${CACHE_PREFIX}-pages`,
				plugins: [
					new ExpirationPlugin({
						maxEntries: 100,
						maxAgeSeconds: 7 * 24 * 60 * 60,
					}),
				],
			}),
		},
	],
});

// Only a path on this site is opened, so a push can never send someone elsewhere.
const getSameOriginUrl = (href: string | null | undefined): string => {
	const url = new URL(href || DEFAULT_HREF, self.location.origin);

	return url.origin === self.location.origin ? url.href : new URL(DEFAULT_HREF, self.location.origin).href;
};

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((names) => Promise.all(names.filter((name) => !name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name)))),
	);
});

self.addEventListener('push', (event) => {
	const payload = event.data?.json() as PushPayload | undefined;

	if (!payload?.title) {
		return;
	}

	event.waitUntil(
		self.registration.showNotification(payload.title, {
			body: payload.body ?? undefined,
			icon: '/icon-192.png',
			tag: payload.tag,
			data: { url: getSameOriginUrl(payload.href) },
		}),
	);
});

// Opens the notification's link: in a window of the app that is already open, or in a new one.
self.addEventListener('notificationclick', (event) => {
	event.notification.close();

	const url = (event.notification.data as { url?: string } | null)?.url ?? getSameOriginUrl(DEFAULT_HREF);

	const openLink = async () => {
		const windows = await self.clients.matchAll({ type: 'window' });
		const open = windows[0];

		if (open) {
			await open.focus();
			await open.navigate(url);

			return;
		}

		await self.clients.openWindow(url);
	};

	event.waitUntil(openLink());
});

serwist.addEventListeners();
