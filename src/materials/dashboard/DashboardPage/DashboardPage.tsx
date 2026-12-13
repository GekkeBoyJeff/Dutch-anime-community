'use client';

// DashboardPage is the frame of a dashboard page: its header, and under it the page itself once its data has loaded,
// or the same "niet geladen" with a retry when loading failed, or what a detail that does not exist shows, all in the
// page's white panel (DashboardPanel). A header in the look 'hero' stands on the page colour above that panel instead
// (DashboardHeaderVariant). While the first load runs, the shape of a page shows after a moment; then the page enters
// as a wave in reading order: the elements it returns at its top level, and the cards in the Columns and Stacks among
// them, fade in and rise a little, each next section, cell or card a moment later (DashboardPage.scss), so every page
// waits and appears the same way. A page without data passes no query and shows at once. Its root, in the panel, lays
// out the header and the page in a column, so the page transition (usePageTransition) can take the page on screen as
// one picture while the panel stays; it is at least as tall as what the panel leaves free, so a page can fill the
// screen (the inbox of "Berichten"). Below the desktop width, when its header puts buttons in the tab bar, whose card
// then grows a row taller, it keeps room for that row at its foot, on top of the panel's room for the tab bar, so the
// end of the page never stays under the card; and when its header ends in a search, which stands there under the
// title and the tabs, the page follows closer under it, as the list it searches.

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import Skeleton from '@/materials/basics/Skeleton/Skeleton';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import EmptyState from '@/materials/components/EmptyState/EmptyState';
import type { EmptyStateProps } from '@/materials/components/EmptyState/EmptyState';
import DashboardHeader from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import type { DashboardHeaderProps } from '@/materials/dashboard/DashboardHeader/DashboardHeader';
import DashboardPanel from '@/materials/dashboard/DashboardPanel/DashboardPanel';
import QueryContent from '@/materials/dashboard/QueryContent/QueryContent';
import type { QueryContentQuery } from '@/materials/dashboard/QueryContent/QueryContent';

// The header as a page gives it, and as a get…Header(data) returns it: the header's own props, without the modules and
// the "Jij" module, which the frame takes from the layout.
export type DashboardPageHeader = Omit<DashboardHeaderProps, 'modules' | 'ownModule' | 'currentPath'> & {
	// The address with its query, so the header marks a tab that is in it (&deel=). Defaults to the path.
	currentPath?: string;
};

// A page with data: its query, and the page drawn from that data once it has loaded.
export type DashboardPageWithQuery<T> = {
	// The page's data, from the query beside its loader (notificationsQuery() in notifications.ts); null for a detail
	// that does not exist.
	query: QueryContentQuery<T | null>;
	// What did not load, said under the header with a retry ("Je meldingen zijn niet geladen.").
	failedText: string;
	// What a detail that does not exist shows under the header, with Amelia peeking. Defaults to none.
	missing?: EmptyStateProps;
	// The page itself, given its data once it has loaded.
	children: (data: T) => ReactNode;
};

// A page without data (Apps, a page whose screen is not built yet): no query, so nothing to wait for or to retry. It
// names the props of a page with a query as left out, so TypeScript tells the two apart by `query`.
type DashboardPageWithoutQuery = {
	// Left out: the page has no data.
	query?: undefined;
	// Left out: nothing can fail to load.
	failedText?: undefined;
	// Left out: there is no detail that may not exist.
	missing?: undefined;
	// The page itself, shown at once.
	children: ReactNode;
};

export type DashboardPageProps<T> = DashboardPageHeader & (DashboardPageWithQuery<T> | DashboardPageWithoutQuery);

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
	const isHero = header.variant === 'hero';

	return (
		<>
			{isHero && (
				<DashboardHeader
					modules={modules}
					ownModule={ownModule}
					currentPath={currentPath ?? pathname}
					{...header}
				/>
			)}

			<DashboardPanel>
				<div className="dashboard-page">
					{!isHero && (
						<DashboardHeader
							modules={modules}
							ownModule={ownModule}
							currentPath={currentPath ?? pathname}
							{...header}
						/>
					)}

					{query === undefined && children}

					{query !== undefined && query.data === undefined && query.status === 'pending' && (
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

					{query !== undefined && (
						<QueryContent
							query={query}
							failedText={failedText}
						>
							{(page) => {
								if (page === null) {
									return missing && (
										<EmptyState
											amelia="peeking"
											{...missing}
										/>
									);
								}

								return children(page);
							}}
						</QueryContent>
					)}
				</div>
			</DashboardPanel>
		</>
	);
};

export default DashboardPage;
