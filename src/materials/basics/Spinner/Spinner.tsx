import { classNames } from '@/lib/classNames';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

export type SpinnerProps = {
	// What screen readers say while it spins.
	ariaLabel: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

/**
 * Spinner is a small spinning ring that shows something is loading.
 * A consumer that draws it on a surface of its own colour, such as a Button, sets --spinner-color (the part that turns)
 * and --spinner-track (the ring under it); not set, they are the text colour and the line colour.
 */
const Spinner = ({
	ariaLabel,
	className,
}: SpinnerProps) => {
	return (
		// role="status" makes a screen reader say the hidden text once it appears; the ring itself is only seen.
		<span
			role="status"
			className={classNames('spinner', className)}
		>
			<span
				className="spinner-ring"
				aria-hidden="true"
			/>
			<VisuallyHidden value={ariaLabel} />
		</span>
	);
};

export default Spinner;
