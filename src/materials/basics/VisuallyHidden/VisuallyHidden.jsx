import { classNames } from '@/lib/classNames';

/**
 * VisuallyHidden is text that is invisible on screen but read out by screen readers, such as the name of a button that
 * only shows an icon.
 */
const VisuallyHidden = ({
	value,
	id,
	className,
}) => {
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
