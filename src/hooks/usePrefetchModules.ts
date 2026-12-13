// What: fetches ahead the data of the first page of every module in the viewer's menu (the tabs of the tab bar and
// the modules in the menu its middle tab opens), a moment after the dashboard has opened.
// Why: a phone has no pointer that rests on a link, so without this each module would open with its loading shape the
// first time. The prefetch skips a module closed to the viewer, and loads nothing while the cached data is fresh.
// Use: usePrefetchModules(map, prefetchPage);

import { useEffect } from 'react';

import type { ViewerMap } from '@/lib/dashboardModules';

// How long after the dashboard has opened the modules are fetched, so the page on screen loads first.
const PREFETCH_DELAY = 1000;

export const usePrefetchModules = (map: ViewerMap | undefined, prefetchPage: (url: string) => void) => {
	useEffect(() => {
		if (!map) {
			return undefined;
		}

		const timer = window.setTimeout(() => {
			for (const menuModule of [...map.modules, map.ownModule]) {
				prefetchPage(menuModule.url);
			}
		}, PREFETCH_DELAY);

		return () => window.clearTimeout(timer);
	}, [map, prefetchPage]);
};
