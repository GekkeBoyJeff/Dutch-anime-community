import type { CSSProperties, ReactNode } from 'react';

import { classNames } from '@/lib/classNames';

// How wide each cell is while the row scrolls sideways, as a percentage of the row: on a phone (`default`) and,
// when given, on a tablet. From the first width without a value up, the row is the normal grid again.
export type ColumnsScroll = {
	// The width of each cell on a phone, in percent of the row.
	default: number;
	// The width of each cell on a tablet, in percent of the row. Leave it out to show the grid from a tablet up.
	tablet?: number;
};

export type ColumnsProps = {
	// The <Column> cells in this row.
	children?: ReactNode;
	// Makes the row one line of cells that scrolls sideways on a phone (and a tablet), with the next cell peeking in
	// at the edge of the section, e.g. `{ default: 74, tablet: 39 }` for a row of photos. Leave it out for the grid.
	scroll?: ColumnsScroll;
	// The name of a scrolling row for screen readers. With it the row takes keyboard focus, so the arrow keys scroll
	// it; give it when the cells hold nothing to tab to.
	label?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Columns is a row of the 12-column grid: put `<Column>` cells inside and give each a span. The space between the cells
 * is the one gutter of the grid (24 on a desktop, 16 on a tablet, 12 on a phone), so cards in rows of two, three or
 * four always line up with each other.
 */
const Columns = ({
	children,
	scroll,
	label,
	className,
}: ColumnsProps) => {
	const scrollStyle = scroll && ({
		'--scroll-width': `${scroll.default}%`,
		'--scroll-width-tablet': scroll.tablet === undefined ? undefined : `${scroll.tablet}%`,
	} as CSSProperties);
	// A row that scrolls must be reachable with the keyboard, so a keyboard user can scroll it with the arrow keys.
	// role="region" with a name lets a screen reader announce what it is when it gets focus.
	const isFocusable = Boolean(scroll && label);

	return (
		<div
			className={classNames('columns', scroll && 'is-scroll', scroll?.tablet !== undefined && 'is-scroll-tablet', className)}
			style={scrollStyle}
			role={isFocusable ? 'region' : undefined}
			aria-label={isFocusable ? label : undefined}
			tabIndex={isFocusable ? 0 : undefined}
		>
			{children}
		</div>
	);
};

export default Columns;
