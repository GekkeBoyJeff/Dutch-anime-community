import { classNames } from '@/lib/classNames';
import { formatCount } from '@/lib/formatCount';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

/**
 * Pill is a filter pill above a list: one of a row of choices, such as the kinds of event above the agenda. A pill
 * without a url is a toggle button, so a screen reader hears whether it is on.
 */
const Pill = ({
	value,
	icon,
	count,
	isCountApart = false,
	isActive = false,
	url,
	ariaPressed,
	className,
	...rest
}) => {
	// aria-pressed is only allowed on a button, so a pill with a url does not get it.
	const isPressed = url ? ariaPressed : (ariaPressed ?? isActive);

	return (
		<Interactive
			url={url}
			ariaPressed={isPressed}
			className={classNames('pill', isActive && 'is-active', isCountApart && count === 0 && 'is-empty', className)}
			{...rest}
		>
			{icon && <Icon name={icon} />}
			{value}
			{typeof count === 'number' && !isCountApart && ` · ${count}`}
			{typeof count === 'number' && isCountApart && (
				<span
					// A new count is a new element, so it enters with the tick in the stylesheet.
					key={count}
					className="pill-count"
				>
					{formatCount(count)}
				</span>
			)}
		</Interactive>
	);
};

export default Pill;
