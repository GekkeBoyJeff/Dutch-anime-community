'use client';

// Pagination is a row of page numbers with previous and next buttons, for a list that is split over pages. Long ranges
// are shortened with "…" around the current page, and it renders nothing when there is only one page.

// 'use client' makes this component also run in the browser: the current page is React state (in usePagination).

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

import { usePagination } from './usePagination';

// The texts a screen reader reads out. Every one is optional and falls back to English.
export type PaginationTranslations = {
	// The name of the navigation landmark. Defaults to 'Pagination'.
	rootLabel?: string;
	// The previous button. Defaults to 'Previous page'.
	prevTriggerLabel?: string;
	// The next button. Defaults to 'Next page'.
	nextTriggerLabel?: string;
	// The jump to the first page. Defaults to 'First page'.
	firstTriggerLabel?: string;
	// The jump to the last page. Defaults to 'Last page'.
	lastTriggerLabel?: string;
	// The name of each page number; {page} and {totalPages} are filled in. Defaults to 'Go to page {page}'.
	itemLabel?: string;
};

// The page and page size handed to `onPageChange` and `getPageUrl`.
export type PaginationChange = {
	// The page that was chosen, starting at 1.
	page: number;
	// Items per page, as the component was given it.
	pageSize: number;
};

export type PaginationProps = {
	// The current page (starting at 1), when the parent keeps track of it. Use it with `onPageChange`.
	page?: number;
	// The page to start on, when the component tracks the page itself. Defaults to 1.
	defaultPage?: number;
	// The total number of items. With `pageSize` this gives the number of pages. Pass this or `totalPages`.
	count?: number;
	// Items per page, used with `count`. Defaults to 10.
	pageSize?: number;
	// The number of pages, when you already know it.
	totalPages?: number;
	// How many page numbers show on each side of the current one. Defaults to 1.
	siblingCount?: number;
	// How many page numbers always show at the start and the end. Defaults to 1.
	boundaryCount?: number;
	// 'button' renders buttons; 'link' renders real links, so search engines can follow them. Defaults to 'button'.
	variant?: 'button' | 'link';
	// Called whenever the page changes.
	onPageChange?: (change: PaginationChange) => void;
	// Builds the address of a page, for variant 'link'.
	getPageUrl?: (change: PaginationChange) => string;
	// Shows the previous and next buttons. Defaults to true.
	hasControls?: boolean;
	// Shows the jumps to the first and last page. Defaults to false.
	hasEdges?: boolean;
	// Disables every button. Defaults to false.
	disabled?: boolean;
	// The screen-reader texts, to translate them. Each one left out keeps its English default.
	translations?: PaginationTranslations;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const DEFAULT_TRANSLATIONS: Required<PaginationTranslations> = {
	rootLabel: 'Pagination',
	prevTriggerLabel: 'Previous page',
	nextTriggerLabel: 'Next page',
	firstTriggerLabel: 'First page',
	lastTriggerLabel: 'Last page',
	itemLabel: 'Go to page {page}',
};

// One arrow button: previous, next, first or last.
type ArrowControl = {
	key: 'first' | 'prev' | 'next' | 'last';
	target: number;
	label: string;
	icon: IconName;
	isDisabled: boolean;
};

const Pagination = ({
	page,
	defaultPage = 1,
	count,
	pageSize = 10,
	totalPages,
	siblingCount = 1,
	boundaryCount = 1,
	variant = 'button',
	onPageChange,
	getPageUrl,
	hasControls = true,
	hasEdges = false,
	disabled = false,
	translations,
	className,
}: PaginationProps) => {
	const texts = { ...DEFAULT_TRANSLATIONS, ...translations };

	let pageTotal = 1;
	if (totalPages !== undefined) {
		pageTotal = totalPages;
	} else if (count !== undefined) {
		pageTotal = Math.max(1, Math.ceil(count / pageSize));
	}

	const { pages, active, setPage } = usePagination({
		totalPages: pageTotal,
		page,
		defaultPage,
		siblingCount,
		boundaryCount,
		onPageChange: (nextPage) => onPageChange?.({
			page: nextPage,
			pageSize,
		}),
	});

	if (pageTotal <= 1) {
		return null;
	}

	const isFirst = active <= 1;
	const isLast = active >= pageTotal;

	const buildPageUrl = (target: number) => {
		if (variant !== 'link' || !getPageUrl) {
			return undefined;
		}

		return getPageUrl({
			page: target,
			pageSize,
		});
	};

	const formatPageLabel = (target: number) =>
		texts.itemLabel.replace('{page}', String(target)).replace('{totalPages}', String(pageTotal));

	const renderArrow = ({ key, target, label, icon, isDisabled }: ArrowControl) => (
		<li key={key} className="pagination-item">
			<Interactive
				className={classNames('pagination-control', `is-${key}`)}
				url={buildPageUrl(target)}
				disabled={disabled || isDisabled}
				ariaLabel={label}
				onClick={() => setPage(target)}
			>
				<Icon name={icon} className="pagination-icon" />
				<VisuallyHidden value={label} />
			</Interactive>
		</li>
	);

	return (
		<nav className={classNames('pagination', className)} aria-label={texts.rootLabel}>
			<ul className="pagination-list">
				{hasEdges && renderArrow({
					key: 'first',
					target: 1,
					label: texts.firstTriggerLabel,
					icon: 'chevrons-left',
					isDisabled: isFirst,
				})}
				{hasControls && renderArrow({
					key: 'prev',
					target: active - 1,
					label: texts.prevTriggerLabel,
					icon: 'chevron-left',
					isDisabled: isFirst,
				})}

				{pages.map((entry, index) => {
					// The "…" is hidden from screen readers: each page number already says which page it is.
					if (entry === 'dots') {
						return (
							<li
								key={`dots-${index}`}
								className="pagination-item is-ellipsis"
								aria-hidden="true"
							>
								<span className="pagination-ellipsis">
									<Icon name="dots" />
								</span>
							</li>
						);
					}

					const isActive = entry === active;

					return (
						<li key={entry} className="pagination-item">
							<Interactive
								className={classNames('pagination-page', isActive && 'is-active')}
								url={buildPageUrl(entry)}
								disabled={disabled}
								ariaLabel={formatPageLabel(entry)}
								ariaCurrent={isActive ? 'page' : undefined}
								data-selected={isActive || undefined}
								onClick={() => setPage(entry)}
							>
								{entry}
							</Interactive>
						</li>
					);
				})}

				{hasControls && renderArrow({
					key: 'next',
					target: active + 1,
					label: texts.nextTriggerLabel,
					icon: 'chevron-right',
					isDisabled: isLast,
				})}
				{hasEdges && renderArrow({
					key: 'last',
					target: pageTotal,
					label: texts.lastTriggerLabel,
					icon: 'chevrons-right',
					isDisabled: isLast,
				})}
			</ul>
		</nav>
	);
};

export default Pagination;
