'use client';

// The query cache (TanStack Query) around every page, which the screens outside the dashboard load through (Storybook,
// "For developers › Data and the cache", "Two caches"). A client file of its own beside the root layout, because that
// layout is a server component and a cache lives in the browser. The dashboard keeps a cache of its own inside this one.

import { QueryClientProvider } from '@tanstack/react-query';

import { createQueryClient } from '@/data/createQueryClient';

// The browser's one cache, made on first use and kept while the visit lasts, so moving between pages keeps what loaded.
let browserQueryClient;

// A new cache for every page the build draws, so one page's data never ends up in another's; in the browser always the
// same one.
const getQueryClient = () => {
	if (typeof window === 'undefined') {
		return createQueryClient();
	}

	browserQueryClient ??= createQueryClient();

	return browserQueryClient;
};

const QueryCacheProvider = ({
	// The page of the current address, inside its own layouts.
	children,
}) => (
	<QueryClientProvider client={getQueryClient()}>
		{children}
	</QueryClientProvider>
);

export default QueryCacheProvider;
