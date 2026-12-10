'use client';

// DashboardPage is the frame of a dashboard page: its header, and under it the page itself once its data has loaded,
// or the same "niet geladen" with a retry when loading failed, or what a detail that does not exist shows. While the
// first load runs, the shape of a page shows after a moment; what comes under the header then enters softly
// (DashboardPage.scss), so every page waits and appears the same way. Its root lays out nothing (display: contents):
// the layout's panel lays out the header and the page. It runs in
// the browser ('use client'): it reads the dashboard from the layout and the address there.

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardHeaderProps } from '@/materials/dashboard/DashboardHeader/DashboardHeader';

// The part of a query's result the frame reads: TanStack Query's useQuery gives it as it is.
export type DashboardPageQuery<T> = {
	// 'pending' while it loads the first time, 'error' when that failed, 'success' once it has loaded.
	status: 'pending' | 'error' | 'success';
	// The page's data, undefined until it has loaded, and null for a detail that does not exist.
	data: T | null | undefined;
	// Loads it again, for the retry.
	refetch: () => unknown;
};

// The header as a page gives it, and as a get…Header(data) returns it: the header's own props, without the modules and
// the "Jij" module, which the frame takes from the layout.
export type DashboardPageHeader = Omit<DashboardHeaderProps, 'modules' | 'ownModule' | 'currentPath'> & {
	// The address with its query, so the header marks a tab that is in it (&deel=). Defaults to the path.
	currentPath?: string;
};

export type DashboardPageProps<T> = DashboardPageHeader & {
	// The page's data, from the query beside its loader (notificationsQuery() in notifications.ts).
	query: DashboardPageQuery<T>;
	// What did not load, said under the header with a retry ("Je meldingen zijn niet geladen.").
	failedText: string;
	// What a detail that does not exist shows under the header, with Amelia peeking. Defaults to none.
	missing?: EmptyStateProps;
	// The page itself, given its data once it has loaded.
	children: (data: T) => ReactNode;
};

// Once a page has data it keeps showing it, also while it loads again or when loading again fails, so going back to
// a page never shows an empty screen.
const DashboardPage = <T,>({
	currentPath,
	query,
	failedText,
	missing,
	children,
	...header
}: DashboardPageProps<T>) => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const { data } = query;

	return (
		<div className="dashboard-page">
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={currentPath ?? pathname}
				{...header}
			/>

			{data === undefined && query.status === 'pending' && (
				<div
					className="dashboard-page-loading"
					role="status"
				>
					<VisuallyHidden value="De pagina laadt." />
					<Skeleton />
					<Skeleton />
					<Skeleton />
				</div>
			)}

			{data === undefined && query.status === 'error' && (
				<InlineError
					text={failedText}
					onRetry={() => query.refetch()}
				/>
			)}

			{data === null && missing && (
				<EmptyState
					amelia="peeking"
					{...missing}
				/>
			)}

			{data !== undefined && data !== null && children(data)}
		</div>
	);
};

export default DashboardPage;
