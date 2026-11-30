// Pill is a filter pill: one of a row of choices above a list, such as the kinds of event above the agenda. One pill
// in a row is always the chosen one. A pill without a url is a toggle button, so a screen reader hears whether it is on.

import { classNames } from '@/lib/classNames';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { InteractiveProps } from '@/materials/basics/Interactive/Interactive';

// A Pill takes everything a clickable thing takes (url, onClick, disabled, …) plus these.
export type PillProps = InteractiveProps & {
	// The visible text.
	value: string;
	// How many results this filter matches, written after the text ("Nieuws · 8").
	count?: number;
	// Marks the pill as the chosen filter: it fills in with the surface's selected colour. Defaults to false.
	isActive?: boolean;
};

const Pill = ({
	value,
	count,
	isActive = false,
	url,
	ariaPressed,
	className,
	...rest
}: PillProps) => {
	// aria-pressed is only allowed on a button, so a pill with a url does not get it.
	const isPressed = url ? ariaPressed : (ariaPressed ?? isActive);

	return (
		<Interactive
			url={url}
			ariaPressed={isPressed}
			className={classNames('pill', isActive && 'is-active', className)}
			{...rest}
		>
			{value}
			{typeof count === 'number' && ` · ${count}`}
		</Interactive>
	);
};

export default Pill;
