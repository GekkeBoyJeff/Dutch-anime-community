// Pill is a filter pill above a list: one of a row of choices, such as the kinds of event above the agenda, the button
// that opens a list's filter or shows its archive, or a chosen filter that takes itself off. A pill without a url is a
// toggle button, so a screen reader hears whether it is on.

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { InteractiveProps } from '@/materials/basics/Interactive/Interactive';

// A Pill takes everything a clickable thing takes (url, onClick, disabled, …) plus these.
export type PillProps = InteractiveProps & {
	// The visible text.
	value: string;
	// An icon with the text, such as the archive before "Archief". Defaults to none.
	icon?: IconName;
	// Where the icon goes: before the text, or after it, as the cross of a filter that takes itself off. Defaults to
	// 'start'.
	iconPosition?: 'start' | 'end';
	// How many results this filter matches, written after the text ("Nieuws · 8"). Defaults to none.
	count?: number;
	// Writes the count apart, smaller and in grey ("Alle 6"), and a pill whose count is 0 all in grey, as the rows of
	// filters above the dashboard's lists do. Defaults to false: the count follows a dot ("Nieuws · 8").
	isCountApart?: boolean;
	// Marks the pill as the chosen filter: it fills in with the surface's selected colour. Defaults to false.
	isActive?: boolean;
};

const COUNT_FORMAT = new Intl.NumberFormat('nl-NL');

const Pill = ({
	value,
	icon,
	iconPosition = 'start',
	count,
	isCountApart = false,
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
			className={classNames('pill', isActive && 'is-active', isCountApart && count === 0 && 'is-empty', icon && iconPosition === 'end' && 'is-icon-end', className)}
			{...rest}
		>
			{icon && iconPosition === 'start' && <Icon name={icon} />}
			{value}
			{icon && iconPosition === 'end' && <Icon name={icon} />}
			{typeof count === 'number' && !isCountApart && ` · ${count}`}
			{typeof count === 'number' && isCountApart && (
				<span
					// A new count is a new element, so it enters with the tick in the stylesheet.
					key={count}
					className="pill-count"
				>
					{COUNT_FORMAT.format(count)}
				</span>
			)}
		</Interactive>
	);
};

export default Pill;
