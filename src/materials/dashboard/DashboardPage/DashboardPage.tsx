'use client';

// DashboardPage is the frame of a dashboard page: its header, and under it the page itself once its data has loaded,
// or the same "niet geladen" with a retry when loading failed. It runs in the browser ('use client'): it reads the
// dashboard from the layout and the address there.

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import InlineError from '@/materials/components/InlineError/InlineError';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardHeaderProps } from '@/materials/dashboard/DashboardHeader/DashboardHeader';

// The part of a query's result the frame reads: TanStack Query's useQuery gives it as it is.
export type DashboardPageQuery<T> = {
	// 'pending' while it loads the first time, 'error' when that failed, 'success' once it has loaded.
	status: 'pending' | 'error' | 'success';
	// The page's data, undefined until it has loaded.
	data: T | undefined;
	// Loads it again, for the retry.
	refetch: () => unknown;
};

// The header's own props, without the modules, the "Jij" module and the path, which the frame takes from the layout
// and the address.
type DashboardPageHeader = Omit<DashboardHeaderProps, 'modules' | 'ownModule' | 'currentPath'>;

export type DashboardPageProps<T> = DashboardPageHeader & {
	// The page's data, from the query beside its loader (notificationsQuery() in loadNotifications.ts).
	query: DashboardPageQuery<T>;
	// What did not load, said under the header with a retry ("Je meldingen zijn niet geladen.").
	failedText: string;
	// The page itself, given its data once it has loaded.
	children: (data: T) => ReactNode;
};

// Once a page has data it keeps showing it, also while it loads again or when loading again fails, so going back to
// a page never shows an empty screen.
const DashboardPage = <T,>({
	query,
	failedText,
	children,
	...header
}: DashboardPageProps<T>) => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const { data } = query;

	return (
		<>
			<DashboardHeader
				modules={modules}
				ownModule={ownModule}
				currentPath={pathname}
				{...header}
			/>

			{data === undefined && query.status === 'error' && (
				<InlineError
					text={failedText}
					onRetry={() => query.refetch()}
				/>
			)}

			{data !== undefined && children(data)}
		</>
	);
};

export default DashboardPage;
