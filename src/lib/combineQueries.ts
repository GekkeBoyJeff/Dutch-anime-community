// What: combines the results of several queries into the one result DashboardPage and QueryContent draw: the data once
// every query that is switched on has loaded, failed as soon as one of them failed, and a retry that loads the failed
// ones again. A query switched off (`enabled: false`) counts for nothing. A frame can also wait for the parts under it
// that show their own failure in their place (`parts`): it passes its data on once each of them has answered, loaded or
// failed, but fails only with its own queries, and a part that loads again (its retry) holds nothing back.
// Why: a frame or part whose data comes from the queries of several subjects (Start) waits, fails and retries as one,
// as a single query does, while each query stays shared with the pages it belongs to; with its parts, the whole page
// enters at once instead of each part a moment after the frame.
// Use: const frame = combineQueries([events, staff], { events: events.data ?? [], staff: staff.data ?? [] }, [notes]);

import type { UseQueryResult } from '@tanstack/react-query';

import type { QueryContentQuery } from '@/materials/dashboard/QueryContent/QueryContent';

// A part a frame waits for: TanStack Query's result, or what combineQueries returns.
type WaitedQuery = {
	// Whether it is switched on: a part switched off is not waited for.
	isEnabled: boolean;
	// Whether it has answered at least once, loaded or failed; it stays so while it loads again.
	isFetched: boolean;
};

// What combineQueries returns: what DashboardPage and QueryContent draw, and what a frame waits for when it is a part.
export type CombinedQuery<T> = QueryContentQuery<T> & WaitedQuery;

// `data` may be built from what has loaded so far: it is passed on only once every query asked for has its data and
// every part asked for has answered.
export const combineQueries = <T>(queries: UseQueryResult<unknown>[], data: T, parts: WaitedQuery[] = []): CombinedQuery<T> => {
	const asked = queries.filter((query) => query.isEnabled);
	const askedParts = parts.filter((part) => part.isEnabled);
	const haveAnswered = askedParts.every((part) => part.isFetched);
	const hasLoaded = haveAnswered && asked.every((query) => query.data !== undefined);
	const failedQueries = asked.filter((query) => query.status === 'error');
	let status: QueryContentQuery<T>['status'] = 'pending';

	if (failedQueries.length > 0) {
		status = 'error';
	} else if (hasLoaded) {
		status = 'success';
	}

	return {
		status,
		data: hasLoaded ? data : undefined,
		refetch: () => Promise.all(failedQueries.map((query) => query.refetch())),
		isEnabled: asked.length > 0,
		isFetched: haveAnswered && asked.every((query) => query.isFetched),
	};
};
