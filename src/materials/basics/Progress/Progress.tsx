// Progress is a horizontal bar that fills up to show how far a task (an upload, a form) has come.
// A consumer can give the filled part another colour with --progress-color; not set, it takes the text colour.

import type { CSSProperties } from 'react';

export type ProgressProps = {
	// How far along it is, from 0 to max.
	value: number;
	// The value that means "done". Defaults to 100.
	max?: number;
	// What is loading, for screen readers, e.g. 'Upload progress'.
	ariaLabel?: string;
};

const Progress = ({
	value,
	max = 100,
	ariaLabel,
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
			className="progress"
		>
			<span
				className="progress-bar"
				// As long as the track and slid in by a transform, so its rounded end keeps its shape.
				style={{ '--progress-percent': `${percent}%` } as CSSProperties}
			/>
		</div>
	);
};

export default Progress;
