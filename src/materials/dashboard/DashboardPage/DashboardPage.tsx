'use client';

// DashboardPage is the frame of a dashboard page: its header, and under it the page itself once its data has loaded,
// or the same "niet geladen" with a retry when loading failed, or what a detail that does not exist shows, all in the
// page's white panel (DashboardPanel). A header in the look 'hero' stands on the page colour above that panel instead
// (DashboardHeaderVariant), with under it, once the data has loaded, what the page puts there (heroContent), such as
// the coming events on a member's Start. While the first load runs, the shape of a page shows after a moment, the one
// the page names (loadingShape: a few cards, or the list and open conversation of an inbox), on the page colour for a
// page that puts part of itself there, so the panel does not move down when that part arrives; then
// the page enters as a wave in reading order: the elements it returns at its top level, and the cards in the Columns
// and Stacks among them, fade in and rise a little, each next section, cell or card a moment later
// (DashboardPage.scss), so every page waits and appears the same way. A page without data passes no query and shows at
// once. Its root holds both parts, the one on the page colour and the one in the panel, so the wave and the page
// transition (usePageTransition) reach every card of the page; the part in the panel lays out the header and the page
// in a column, so the transition can take the page on screen as one picture while the panel stays, and the part on the
// page colour leaves as a picture of its own. The part in the panel is at least as tall as what the panel leaves free,
// so a page can fill the screen (the inbox of "Berichten"). Below the desktop width, when its header puts buttons in
// the tab bar, whose card then grows a row taller, it keeps room for that row at its foot, on top of the panel's room
// for the tab bar, so the end of the page never stays under the card; and when its header ends in a search, which
// stands there under the title and the tabs, the page follows closer under it, as the list it searches.

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import { useDashboard } from '@/hooks/useDashboard';
import { classNames } from '@/lib/classNames';
import Column from '@/materials/basics/Column/Column';
import Columns from '@/materials/basics/Columns/Columns';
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

// How a page looks while its first load runs: 'cards', a few cards under each other, as most pages; or 'inbox', the
// rows of a list beside an open conversation, as "Berichten › Mail" and "Formulieren".
type DashboardPageLoadingShape = 'cards' | 'inbox';

// A page with data: its query, and the page drawn from that data once it has loaded.
export type DashboardPageWithQuery<T> = {
	// The page's data, from the query beside its loader (notificationsQuery() in notifications.ts); null for a detail
	// that does not exist.
	query: QueryContentQuery<T | null>;
	// What did not load, said under the header with a retry ("Je meldingen zijn niet geladen.").
	failedText: string;
	// What a detail that does not exist shows under the header, with Amelia peeking. Defaults to none.
	missing?: EmptyStateProps;
	// The shape of the page while its first load runs, so every block waits in its place. Defaults to 'cards'.
	loadingShape?: DashboardPageLoadingShape;
	// The page itself, given its data once it has loaded.
	children: (data: T) => ReactNode;
	// What stands on the page colour under a 'hero' header, given the same data once it has loaded, such as the coming
	// events on a member's Start; a standard card in it is white, as the page colour's cards are. Only with the header's
	// look 'hero'. Defaults to none.
	heroContent?: (data: T) => ReactNode;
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
	// Left out: nothing loads.
	loadingShape?: undefined;
	// The page itself, shown at once.
	children: ReactNode;
	// Left out: nothing loads for the page colour to show.
	heroContent?: undefined;
};

export type DashboardPageProps<T> = DashboardPageHeader & (DashboardPageWithQuery<T> | DashboardPageWithoutQuery);

// How many rows the list of an inbox shows while it loads: as many as fill a laptop's screen.
const INBOX_ROW_COUNT = 8;

// The lines of the text of a mail while it loads.
const MAIL_LINE_WIDTHS = ['92%', '86%', '64%', '90%', '40%'];

// An inbox while it loads, in the columns of the inbox it becomes (MessageInbox): above the list the places of its
// Filter and Archief buttons, the list's rows (the sender, the subject and the start of the text), and beside it, on a
// computer, the open conversation: its subject and address, a mail with its sender and text, and the answer field.
const InboxLoading = () => (
	<Columns>
		<Column
			span={{
				default: 12,
				desktop: 4,
			}}
			className="dashboard-page-loading-list"
		>
			<div className="dashboard-page-loading-bar">
				<Skeleton
					width="5.5rem"
					height="2.5rem"
				/>
				<Skeleton
					width="6.5rem"
					height="2.5rem"
				/>
			</div>
			{Array.from({ length: INBOX_ROW_COUNT }, (_, index) => (
				<div
					key={index}
					className="dashboard-page-loading-row"
				>
					<Skeleton
						width="46%"
						height="0.8125rem"
					/>
					<Skeleton
						width="72%"
						height="0.75rem"
					/>
					<Skeleton
						width="88%"
						height="0.6875rem"
					/>
				</div>
			))}
		</Column>
		<Column
			span={{
				default: 12,
				desktop: 8,
			}}
			className="dashboard-page-loading-conversation"
		>
			<div className="dashboard-page-loading-head">
				<Skeleton
					width="52%"
					height="1.25rem"
				/>
				<Skeleton
					width="26%"
					height="0.75rem"
				/>
			</div>
			<div className="dashboard-page-loading-chat">
				<div className="dashboard-page-loading-mail">
					<div className="dashboard-page-loading-from">
						<Skeleton
							width="2.25rem"
							height="2.25rem"
						/>
						<div className="dashboard-page-loading-sender">
							<Skeleton
								width="34%"
								height="0.8125rem"
							/>
							<Skeleton
								width="58%"
								height="0.6875rem"
							/>
						</div>
					</div>
					<div className="dashboard-page-loading-text">
						{MAIL_LINE_WIDTHS.map((width) => (
							<Skeleton
								key={width}
								width={width}
								height="0.75rem"
							/>
						))}
					</div>
				</div>
			</div>
			<div className="dashboard-page-loading-answer">
				<div className="dashboard-page-loading-field">
					<Skeleton
						width="40%"
						height="0.75rem"
					/>
				</div>
			</div>
		</Column>
	</Columns>
);

// The shape of a page while its first load runs, shown after a moment (DashboardPage.scss): a few cards, or an inbox.
const PageLoading = ({ shape }: { shape: DashboardPageLoadingShape }) => (
	<div
		className={classNames('dashboard-page-loading', `is-${shape}`)}
		role="status"
	>
		<VisuallyHidden value="De pagina laadt." />
		{shape === 'cards' && (
			<>
				<Skeleton />
				<Skeleton />
				<Skeleton />
			</>
		)}
		{shape === 'inbox' && <InboxLoading />}
	</div>
);

// Once a page has data it keeps showing it, also while it loads again or when loading again fails, so going back to
// a page never shows an empty screen.
const DashboardPage = <T,>({
	currentPath,
	query,
	failedText,
	missing,
	loadingShape = 'cards',
	children,
	heroContent,
	...header
}: DashboardPageProps<T>) => {
	const pathname = usePathname();
	const { modules, ownModule } = useDashboard();
	const isHero = header.variant === 'hero';
	const data = query?.data;
	const isFirstLoad = query !== undefined && data === undefined && query.status === 'pending';
	// A page that puts part of itself on the page colour waits there, so the panel does not move down when that part
	// arrives.
	const isWaitingOnPageColour = isFirstLoad && isHero && heroContent !== undefined;
	// The part on the page colour shows once the data is there, as the panel's part does; a detail that does not exist
	// has none.
	const hasHeroContent = isHero && heroContent !== undefined && data !== undefined && data !== null;

	return (
		<div className="dashboard-page">
			{isHero && (
				<div className="dashboard-page-hero">
					<DashboardHeader
						modules={modules}
						ownModule={ownModule}
						currentPath={currentPath ?? pathname}
						{...header}
					/>
					{isWaitingOnPageColour && <PageLoading shape={loadingShape} />}
					{hasHeroContent && heroContent(data)}
				</div>
			)}

			<DashboardPanel>
				<div className="dashboard-page-body">
					{!isHero && (
						<DashboardHeader
							modules={modules}
							ownModule={ownModule}
							currentPath={currentPath ?? pathname}
							{...header}
						/>
					)}

					{query === undefined && children}

					{isFirstLoad && !isWaitingOnPageColour && <PageLoading shape={loadingShape} />}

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
		</div>
	);
};

export default DashboardPage;
