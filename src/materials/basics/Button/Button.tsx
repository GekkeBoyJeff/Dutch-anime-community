'use client';

// 'use client' lets the button read the defaults of the frame around it (useButtonDefaults).

import type { HTMLAttributes } from 'react';

import { useButtonDefaults } from '@/hooks/useButtonDefaults';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { InteractiveProps } from '@/materials/basics/Interactive/Interactive';
import Spinner from '@/materials/basics/Spinner/Spinner';

// How a button looks:
// primary: the one main action on a screen, in the colorset's action colour (yellow; dark on the yellow 'primary'
// colorset).
// secondary: a quieter action, a white control.
// tertiary: a firm action without the yellow, filled in the colour of the text with the surface's colour as its words:
// dark on a light surface, light on a dark one ("Kaart tonen").
// outline: only a line, for an action next to a more important one.
// outline-danger: the same line with red words, for a way out next to a more important action that throws something
// away ("Niet opslaan").
// outline-on-photo: a light line, only on top of a photo, beside a primary button.
// discord: sign in with Discord, the one place Discord's own colour is used.
// danger: an action that removes something for good.
// dashed: only a dashed line, for adding one more of something at the end of a list (a card, a line, a question).
// text: only its words, in the quieter text colour, small and without lifting, for a quiet action in a dense panel
// ("Inklappen"). It takes no size.
// text-danger: the same in red, for a quiet action that takes something away ("Weghalen").
// text-strong: only its words, in the colour of the text and semibold, for adding one more at the end of a list in a
// dense panel ("Regel", "Contact toevoegen"). It takes no size.
// text-underline: only its words, underlined, in the quieter text colour and at the size of the line it stands in, for
// clearing or putting back what is chosen ("Wissen", "Terugzetten"). It takes no size.
export type ButtonVariant =
	| 'primary'
	| 'secondary'
	| 'tertiary'
	| 'outline'
	| 'outline-danger'
	| 'outline-on-photo'
	| 'discord'
	| 'danger'
	| 'dashed'
	| 'text'
	| 'text-danger'
	| 'text-strong'
	| 'text-underline';

// How tall a button is:
// default: 52 high, everywhere on the site.
// small: 46 high (an icon on its own 40), for a smaller spot of the site, such as the footer or a sign-in card, and every
// button with words in the dashboard (useButtonDefaults).
// compact: 36 high with small type and square corners, without lifting: for a narrow panel full of fields, such as the
// page editor's. Keyboard focus looks like the pointer on it.
export type ButtonSize = 'default' | 'small' | 'compact';

// A Button takes everything a clickable thing takes (url, disabled, onClick, ariaLabel, …) plus these.
export type ButtonProps = InteractiveProps & {
	// How the button looks (see ButtonVariant). Defaults to primary.
	variant?: ButtonVariant;
	// How tall the button is (see ButtonSize). Defaults to the frame's size (useButtonDefaults), else default.
	size?: ButtonSize;
	// Where the icon goes: start (before the text, as on a back button) or end. Defaults to the frame's side
	// (useButtonDefaults), else end. Name it only where a button differs from its frame.
	// A button with an icon and no `value` becomes a round icon button, which then needs an ariaLabel.
	iconPosition?: 'start' | 'end';
	// Stretches the button to the full width of its container. Defaults to false.
	isWide?: boolean;
};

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
