// ScrollProgress is a thin bar along the edge of the screen that fills up as you scroll down the page, showing how far
// you have read. It runs on CSS alone (a scroll-driven animation); browsers that cannot do that hide it instead of
// showing a bar that never moves.

import type { CSSProperties } from 'react';

import { classNames } from '@/lib/classNames';

export type ScrollProgressProps = {
	// Whether the bar sits at the top or the bottom of the screen. Defaults to 'top'.
	position?: 'top' | 'bottom';
	// Which colour fills the bar. Defaults to 'primary'.
	color?: 'primary' | 'secondary';
	// How thick the bar is, as any CSS length. Defaults to '3px'.
	height?: string;
};

const ScrollProgress = ({
	position = 'top',
	color = 'primary',
	height = '3px',
}: ScrollProgressProps) => {
	const style = { '--scroll-progress-height': height } as CSSProperties;

	// Hidden from screen readers: the bar only repeats what the scroll position already tells.
	return (
		<div
			className={classNames('scroll-progress', `is-${position}`, `is-${color}`)}
			style={style}
			aria-hidden="true"
		>
			<span className="scroll-progress-bar" />
		</div>
	);
};

export default ScrollProgress;
