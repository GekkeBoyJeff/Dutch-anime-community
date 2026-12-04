// Progress is a horizontal bar that fills up to show how far a task (an upload, a form) has come.
// A consumer can give the filled part another colour with --progress-color; not set, it takes the text colour.

import { classNames } from '@/lib/classNames';

export type ProgressProps = {
	// How far along it is, from 0 to max.
	value: number;
	// The value that means "done". Defaults to 100.
	max?: number;
	// What is loading, for screen readers, e.g. 'Upload progress'.
	ariaLabel?: string;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

const Progress = ({
	value,
	max = 100,
	ariaLabel,
	className,
}: ProgressProps) => {
	const percent = Math.max(0, Math.min(100, (value / max) * 100));

	// role="progressbar" with its aria values lets a screen reader say how far along it is; the bar itself is only seen.
	return (
		<div
			role="progressbar"
			aria-label={ariaLabel}
			aria-valuemin={0}
			aria-valuemax={max}
			aria-valuenow={value}
			className={classNames('progress', className)}
		>
			<span
				className="progress-bar"
				style={{ inlineSize: `${percent}%` }}
			/>
		</div>
	);
};

export default Progress;
