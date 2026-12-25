// The settings of `serwist build`, which makes the service worker after `next build` (see `npm run build`): it bundles
// src/sw.js into out/sw.js with the list of files to keep offline. The worker is written straight into the exported
// site, never into public/, so `npm run dev` does not serve a production worker that would ask for files dev does not
// have. The site registers it in the root layout (SerwistProvider).

import { serwist } from '@serwist/next/config';

export default serwist({
	swSrc: 'src/sw.js',
	swDest: 'out/sw.js',
	// Only files whose name changes with every build (/_next/static/…) and the icon of a notification are kept offline.
	// Pages are always asked from the network first (src/sw.js), so they are not in this list.
	globPatterns: ['.next/static/**/*.{js,css,woff2}', 'public/icon-amelia-192.png'],
	precachePrerendered: false,
});
