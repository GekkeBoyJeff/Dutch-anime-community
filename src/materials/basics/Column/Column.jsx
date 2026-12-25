import { classNames } from '@/lib/classNames';
import { buildResponsiveClasses } from '@/lib/responsive';

/**
 * Column is one cell of the 12-column grid. Always place it inside a `<Columns>` row.
 */
const Column = ({
	span,
	offset,
	children,
	className,
}) => {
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
