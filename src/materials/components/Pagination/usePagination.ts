// What: the logic behind a row of page buttons: which page numbers to show (with 'dots' for a run left out), which page
// is current, and functions to go to another page. Every page you ask for is kept between 1 and the last page.
// Why: Pagination only draws the buttons; the counting lives here, apart from the markup, so it can be read on its own.
// Use: const { pages, active, setPage } = usePagination({ totalPages: pageTotal, page, onPageChange });

'use client';

// 'use client' makes this hook also run in the browser: the current page is React state.
import { useCallback, useState } from 'react';

type UsePaginationOptions = {
	// How many pages there are. Fewer than 1 counts as 1.
	totalPages: number;
	// The current page, when the parent keeps it in its own state. Leave it out to let the hook keep it.
	page?: number;
	// The page to start on when the hook keeps the state. Defaults to 1.
	defaultPage?: number;
	// How many page numbers to show on each side of the current one. Defaults to 1.
	siblingCount?: number;
	// How many page numbers to always show at the start and the end. Defaults to 1.
	boundaryCount?: number;
	// Called with the new page whenever the page changes.
	onPageChange?: (page: number) => void;
};

type UsePaginationResult = {
	// The page numbers to show, in order, with 'dots' where a run of pages is left out.
	pages: (number | 'dots')[];
	// The current page.
	active: number;
	// Goes to that page.
	setPage: (page: number) => void;
	// Goes to the next page.
	goToNext: () => void;
	// Goes to the previous page.
	goToPrevious: () => void;
	// Goes to the first page.
	goToFirst: () => void;
	// Goes to the last page.
	goToLast: () => void;
};

// The same numbers as UsePaginationOptions, with `total` already at least 1 and `active` the current page.
type BuildPagesOptions = {
	total: number;
	active: number;
	siblingCount: number;
	boundaryCount: number;
};

// The whole numbers from start to end, both included.
const buildRange = (start: number, end: number): number[] => {
	const length = Math.max(0, end - start + 1);

	return Array.from({ length }, (_, index) => start + index);
};

// The list of page numbers to show, e.g. [1, 'dots', 4, 5, 6, 'dots', 10]. The list always has the same
// length, so the buttons do not jump around while you page through.
const buildPages = ({ total, active, siblingCount, boundaryCount }: BuildPagesOptions): (number | 'dots')[] => {
	// The start pages, a gap, the current page with its siblings, a gap and the end pages.
	const slotCount = boundaryCount * 2 + 2 + siblingCount * 2 + 1;

	if (total <= slotCount) {
		return buildRange(1, total);
	}

	// The window around the current page stays clear of the start and end pages, with one slot for a gap on each side.
	const lowestStart = boundaryCount + 2;
	const highestEnd = total - boundaryCount - 1;
	const windowStart = Math.min(Math.max(active - siblingCount, lowestStart), highestEnd - siblingCount * 2);
	const windowEnd = windowStart + siblingCount * 2;

	// A gap that hides just one page shows that page instead of 'dots'.
	const leftGap = windowStart === lowestStart ? boundaryCount + 1 : 'dots';
	const rightGap = windowEnd === highestEnd ? total - boundaryCount : 'dots';

	return [
		...buildRange(1, boundaryCount),
		leftGap,
		...buildRange(windowStart, windowEnd),
		rightGap,
		...buildRange(total - boundaryCount + 1, total),
	];
};

// Works both with the page kept in the hook and with the page kept by the parent (pass `page` and `onPageChange`).
export const usePagination = ({
	totalPages,
	page,
	defaultPage = 1,
	siblingCount = 1,
	boundaryCount = 1,
	onPageChange,
}: UsePaginationOptions): UsePaginationResult => {
	const total = Math.max(1, totalPages);
	const [ownPage, setOwnPage] = useState(defaultPage);

	const isControlled = page !== undefined;
	const requestedPage = isControlled ? page : ownPage;
	const active = Math.min(total, Math.max(1, requestedPage));

	// useCallback returns the same function on every render until a value in its list changes.
	const setPage = useCallback(
		(next: number) => {
			const clamped = Math.min(total, Math.max(1, next));

			if (!isControlled) {
				setOwnPage(clamped);
			}

			onPageChange?.(clamped);
		},
		[total, isControlled, onPageChange],
	);

	const goToNext = useCallback(() => setPage(active + 1), [setPage, active]);
	const goToPrevious = useCallback(() => setPage(active - 1), [setPage, active]);
	const goToFirst = useCallback(() => setPage(1), [setPage]);
	const goToLast = useCallback(() => setPage(total), [setPage, total]);

	const pages = buildPages({
		total,
		active,
		siblingCount,
		boundaryCount,
	});

	return {
		pages,
		active,
		setPage,
		goToNext,
		goToPrevious,
		goToFirst,
		goToLast,
	};
};
