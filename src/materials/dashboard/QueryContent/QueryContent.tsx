// QueryContent draws what a part's own query has: nothing while it first loads, an error with a retry when that failed,
// and once there is data what the part draws from it, also while it loads again. It is DashboardPage's lower half, for
// a part under the page's frame such as "Je evenementen" on "Jij".

import type { ReactNode } from 'react';

import InlineError from '@/materials/components/InlineError/InlineError';

// The part of a query's result it reads: TanStack Query's useQuery gives it as it is.
export type QueryContentQuery<T> = {
	// 'pending' while it loads the first time, 'error' when that failed, 'success' once it has loaded.
	status: 'pending' | 'error' | 'success';
	// The data, undefined until it has loaded.
	data: T | undefined;
	// Loads it again, for the retry.
	refetch: () => unknown;
};

export type QueryContentProps<T> = {
	// The part's query, as useQuery gives it.
	query: QueryContentQuery<T>;
	// What the error says when the first load failed ("Je evenementen zijn niet geladen.").
	failedText: string;
	// What the part draws from its data.
	children: (data: T) => ReactNode;
};

const QueryContent = <T,>({
	query,
	failedText,
	children,
}: QueryContentProps<T>) => {
	if (query.data !== undefined) {
		return children(query.data);
	}

	if (query.status === 'error') {
		return (
			<InlineError
				text={failedText}
				onRetry={() => query.refetch()}
			/>
		);
	}

	return null;
};

export default QueryContent;
