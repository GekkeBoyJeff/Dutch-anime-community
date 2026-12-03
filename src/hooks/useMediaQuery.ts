// What: whether a CSS media query matches in the browser now, such as a phone's width or a touch screen, and again
// whenever that changes (a resized window, a turned tablet).
// Why: a few screens choose in code what to show at a width, and they all follow the browser the same way. The static
// export is built without a browser, so there the answer is always false: pick the query so that false is the right
// answer for the built page (usually the desktop).
// Use: const isPhone = useMediaQuery(PHONE_QUERY); the queries the stylesheets use are in breakpoints.mjs.

'use client';

import { useCallback, useSyncExternalStore } from 'react';

// Without a browser (the static export) no query matches.
const getServerSnapshot = (): boolean => false;

export const useMediaQuery = (query: string): boolean => {
	// useSyncExternalStore is React's way to read a value that lives outside React: it reads getSnapshot on every render,
	// and renders again when subscribe reports a change. It subscribes again whenever subscribe is a new function, so
	// that function only changes with the query.
	const subscribe = useCallback((onChange: () => void) => {
		const mediaQuery = window.matchMedia(query);

		mediaQuery.addEventListener('change', onChange);

		return () => mediaQuery.removeEventListener('change', onChange);
	}, [query]);
	const getSnapshot = () => window.matchMedia(query).matches;

	return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};
