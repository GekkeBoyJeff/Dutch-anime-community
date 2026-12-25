// What: a new query cache (TanStack Query) with the defaults every screen of the app loads with.
// Why: the root layout's cache and the dashboard's own must load the same way, so how long data stays fresh and whether
// a failed load is tried again are written once.
// Use: const [queryClient] = useState(createQueryClient); in the dashboard, useState(() => createQueryClient(KEPT_FOR)).

import { QueryClient } from '@tanstack/react-query';

// How long loaded data counts as fresh: a screen opened again within this time shows what it loaded without asking
// again; later it shows it and loads it again behind it. A save loads its own data again or puts what it saved in the
// cache, so this only delays what someone else changed in the meantime.
const FRESH_FOR = 30 * 1000;

// `gcTime` is how long data no screen shows stays in the cache. Defaults to TanStack Query's 5 minutes; the dashboard
// keeps it as long as its copy on the device lasts (src/data/dashboardCache.ts), so a page restored from that copy is
// still there when it is opened.
export const createQueryClient = (gcTime?: number) => new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: FRESH_FOR,
			gcTime,
			// A screen shows its failed state at once, instead of trying three more times first.
			retry: false,
		},
	},
});
