// What: a new query cache (TanStack Query) with the defaults every screen of the app loads with.
// Why: the root layout's cache and the dashboard's own must load the same way, so how long data stays fresh and whether
// a failed load is tried again are written once.
// Use: const [queryClient] = useState(createQueryClient);

import { QueryClient } from '@tanstack/react-query';

// How long loaded data counts as fresh: a screen opened again within this time shows what it loaded without asking
// again; later it shows it and loads it again behind it. A save loads its own data again at once, so this only delays
// what someone else changed in the meantime.
const FRESH_FOR = 30 * 1000;

export const createQueryClient = () => new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: FRESH_FOR,
			// A screen shows its failed state at once, instead of trying three more times first.
			retry: false,
		},
	},
});
