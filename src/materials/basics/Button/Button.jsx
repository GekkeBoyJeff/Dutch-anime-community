'use client';

// 'use client' lets the button read the defaults of the frame around it (useButtonDefaults).

import type { HTMLAttributes } from 'react';

import { useButtonDefaults } from '@/hooks/useButtonDefaults';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Spinner from '@/materials/basics/Spinner/Spinner';
import type { ButtonProps } from '@/types/shapes';

// Base UI (the library behind Menu and Modal) can render a trigger as a Button and passes its own
// attributes along (id, aria-haspopup, keyboard handlers), so all HTML attributes stay allowed here.
// The text always comes from `value`, never from children.
type ButtonElementProps = ButtonProps & HTMLAttributes<HTMLElement> & { children?: never };

/**
 * Button is a button, or a link that looks like one: a word with an optional icon, or only an icon, in one of the looks
 * below. Without a url it is a real `<button>`; with a url it is a link.
 * A consumer that needs a narrower button sets --button-padding-inline (the space on both sides of the word; not set,
 * the standard and small button keep their own), and one whose row of icon-only buttons does not fit sets
 * --button-icon-only-size (their width and height; not set, a finger's tap target). A frame sets the size and the icon
 * side of every button inside it that names none of its own (useButtonDefaults): the dashboard's frame makes them
 * small, with the icon first.
 *
 * On hover and keyboard focus the button lifts a little and an icon after its words moves along (one before them, such
 * as a back arrow, stays still: it would move away from where it points); keyboard focus adds a ring around it, and
 * while it is pressed the button shrinks a little. A toggle button that is switched on (ariaPressed) is filled in the
 * selected colour, and so is a round white icon button while the popup it opens is open (Base UI marks it
 * data-popup-open), such as the ⋯ of Menu. While it is pending (a save that runs) its words and icon fade out and a
 * spinner turns in their place, so it keeps its colour and its size.
 */
const Button = ({
	variant = 'primary',
	size,
	icon,
	iconPosition,
	isWide = false,
	isPending = false,
	value,
	className,
	...rest
}: ButtonElementProps) => {
	const defaults = useButtonDefaults();
	const isIconOnly = Boolean(icon) && !value;
	// The frame's size reaches only a button with words that takes a size: a text button has none, and an icon on its
	// own stays as large as a thumb needs.
	const takesFrameSize = !isIconOnly && !variant.startsWith('text');
	const frameSize = takesFrameSize ? defaults.size : undefined;
	const ownSize = size ?? frameSize ?? 'default';
	const ownIconPosition = iconPosition ?? defaults.iconPosition ?? 'end';

	return (
		<Interactive
			className={classNames(
				'button',
				`is-${variant}`,
				ownSize !== 'default' && `is-${ownSize}`,
				isIconOnly && 'is-icon-only',
				!isIconOnly && icon && ownIconPosition === 'end' && 'is-icon-end',
				isWide && 'is-wide',
				isPending && 'is-pending',
				className,
			)}
			isPending={isPending}
			{...rest}
		>
			{icon && ownIconPosition === 'start' && <Icon name={icon} />}
			{value && <span className="button-value">{value}</span>}
			{icon && ownIconPosition === 'end' && <Icon name={icon} />}
			{isPending && <Spinner ariaLabel="Bezig" />}
		</Interactive>
	);
};

export default Button;
