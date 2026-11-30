// Spinner is a small spinning ring that shows something is loading.

import { classNames } from '@/lib/classNames';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

export type SpinnerProps = {
	// What screen readers say while it spins. Defaults to 'Loading'.
	ariaLabel?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Spinner = ({
	ariaLabel = 'Loading',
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
