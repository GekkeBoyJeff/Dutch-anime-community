import type { MetadataRoute } from 'next';

import { DASHBOARD_URL } from '@/lib/dashboardModules';
import { OWN_CARD_URL } from '@/lib/urls/buildOwnUrls';

// The web app manifest, at /manifest.webmanifest: what a phone or computer needs to install the site and the dashboard
// as one app, and the shortcuts that holding down or right-clicking the app's icon shows. Next.js links it from every
// page.

// The page background colour of the design system (`--secondary` in src/design-system/theme.scss).
// A manifest cannot read CSS, so the value is repeated here; change both together.
const CANVAS_COLOUR = '#f2ebd7';
// The colour of the splash screen (`--tint-yellow`). Android draws the app's icon and name on it while the app opens.
const SPLASH_COLOUR = '#faf0d2';

// A shortcut with its own icon in public/shortcuts: a full square in DAC's yellow with the icon well inside it, so
// a phone can cut a circle out of it.
const buildShortcut = (name: string, url: string, icon: string) => ({
	name,
	url,
	icons: [
		{
			src: `/shortcuts/${icon}.png`,
			sizes: '192x192',
			type: 'image/png',
		},
	],
});

// The static export writes the manifest to a file once, at build time.
export const dynamic = 'force-static';

const manifest = (): MetadataRoute.Manifest => {
	return {
		name: 'Dutch Anime Community',
		short_name: 'DAC',
		description: 'De Nederlandse anime-community.',
		lang: 'nl',
		// Who installed the app before it opened on Start keeps the same app: without an id, a new start_url makes another.
		id: '/',
		start_url: DASHBOARD_URL,
		scope: '/',
		display: 'standalone',
		background_color: SPLASH_COLOUR,
		theme_color: CANVAS_COLOUR,
		icons: [
			{
				src: '/icon-amelia-192.png',
				sizes: '192x192',
				type: 'image/png',
			},
			{
				src: '/icon-amelia-512.png',
				sizes: '512x512',
				type: 'image/png',
			},
			// The same picture again, as one Android may cut to its own shape: it runs to the edges, with Amelia well inside the
			// circle. Without it Android draws the square small in a white circle.
			{
				src: '/icon-amelia-512.png',
				sizes: '512x512',
				type: 'image/png',
				purpose: 'maskable',
			},
		],
		// In order of importance: Android shows the first three, a computer all of them, an iPhone none.
		shortcuts: [
			buildShortcut('Dashboard', DASHBOARD_URL, 'dashboard'),
			buildShortcut('Nieuws', '/nieuws/', 'news'),
			buildShortcut('Profiel', OWN_CARD_URL, 'profile'),
			buildShortcut('Contact', '/contact/', 'contact'),
		],
	};
};

export default manifest;
