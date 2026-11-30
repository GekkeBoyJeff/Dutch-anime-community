// Column is one cell of the 12-column grid. Always place it inside a <Columns> row.

import type { ReactNode } from 'react';

import { classNames } from '@/lib/classNames';
import { buildResponsiveClasses } from '@/lib/responsive';
import type { Responsive } from '@/lib/responsive';

// A number of the 12 grid columns.
export type ColumnSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

// One number for every screen width, or one per screen such as `{ default: 12, tablet: 6, desktop: 4 }`.
export type ResponsiveSpan = Responsive<ColumnSpan>;

export type ColumnProps = {
	// How many of the 12 columns the cell takes. Leave it out for the full width.
	span?: ResponsiveSpan;
	// How many empty columns come before the cell. Defaults to none.
	offset?: ResponsiveSpan;
	// The content of the cell.
	children?: ReactNode;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Column = ({
	span,
	offset,
	children,
	className,
}: ColumnProps) => {
	return (
		<div
			className={classNames(
				'column',
				buildResponsiveClasses('is', span),
				buildResponsiveClasses('is-offset', offset),
				className,
			)}
		>
			{children}
		</div>
	);
};

export default Column;
