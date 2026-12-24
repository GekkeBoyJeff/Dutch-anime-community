import { classNames } from '@/lib/classNames';

export type DividerProps = {
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Divider is a thin line across the width that separates two parts of a page, such as the sections of a form.
 */
const Divider = ({ className }: DividerProps) => {
	return (
		// role="separator" tells a screen reader that the line separates two parts, which a plain <div> does not say.
		<div
			role="separator"
			className={classNames('divider', className)}
		/>
	);
};

export default Divider;
