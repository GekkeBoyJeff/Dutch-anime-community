import { classNames } from '@/lib/classNames';

export type VisuallyHiddenProps = {
	// The text only screen readers hear.
	value: string;
	// An id, so another element can point at this text (a dialog uses it as its name).
	id?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * VisuallyHidden is text that is invisible on screen but read out by screen readers, such as the name of a button that
 * only shows an icon.
 */
const VisuallyHidden = ({
	value,
	id,
	className,
}: VisuallyHiddenProps) => {
	return (
		// sr-only (base.scss) shrinks the text to nothing visible instead of display: none, which screen readers would skip.
		<span
			className={classNames('sr-only', className)}
			id={id}
		>
			{value}
		</span>
	);
};

export default VisuallyHidden;
