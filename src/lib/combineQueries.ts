// What: combines the results of several queries into the one result DashboardPage and QueryContent draw: the data once
// every query that is switched on has loaded, failed as soon as one of them failed, and a retry that loads the failed
// ones again. A query switched off (`enabled: false`) counts for nothing.
// Why: a frame or part whose data comes from the queries of several subjects (Start) waits, fails and retries as one,
// as a single query does, while each query stays shared with the pages it belongs to.
// Use: const frame = combineQueries([events, staff], { events: events.data ?? [], staff: staff.data ?? [] });

import type { UseQueryResult } from '@tanstack/react-query';

import type { QueryContentQuery } from '@/materials/dashboard/QueryContent/QueryContent';

// `data` may be built from what has loaded so far: it is passed on only once every query asked for has its data.
export const combineQueries = <T>(queries: UseQueryResult<unknown>[], data: T): QueryContentQuery<T> => {
	const asked = queries.filter((query) => query.isEnabled);
	const hasLoaded = asked.every((query) => query.data !== undefined);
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
	};
};
