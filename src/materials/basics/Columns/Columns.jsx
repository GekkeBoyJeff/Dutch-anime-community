import { classNames } from '@/lib/classNames';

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
}) => {
	const scrollStyle = scroll && ({
		'--scroll-width': `${scroll.default}%`,
		'--scroll-width-tablet': scroll.tablet === undefined ? undefined : `${scroll.tablet}%`,
	});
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
