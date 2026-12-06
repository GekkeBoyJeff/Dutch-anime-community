// Button is a button, or a link that looks like one: a word with an optional icon, or only an icon, in one of the looks
// below. Without a url it is a real <button>; with a url it is a link.
// A consumer that needs a narrower button sets --button-padding-inline (the space on both sides of the word; not set,
// the standard and small button keep their own).

import type { HTMLAttributes } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import type { InteractiveProps } from '@/materials/basics/Interactive/Interactive';

// How a button looks:
// primary: the one main action on a screen, in the colorset's action colour (yellow; dark on the yellow 'primary'
// colorset).
// secondary: a quieter action, a white control.
// outline: only a line, for an action next to a more important one.
// outline-on-photo: a light line, only on top of a photo, beside a primary button.
// discord: sign in with Discord, the one place Discord's own colour is used.
// danger: an action that removes something for good.
// dashed: only a dashed line, for adding one more of something at the end of a list (a card, a line, a question).
// text: only its words, in the quieter text colour, small and without lifting, for a quiet action in a dense panel
// ("Inklappen"). It takes no size.
// text-danger: the same in red, for a quiet action that takes something away ("Weghalen").
export type ButtonVariant =
	| 'primary'
	| 'secondary'
	| 'outline'
	| 'outline-on-photo'
	| 'discord'
	| 'danger'
	| 'dashed'
	| 'text'
	| 'text-danger';

// How tall a button is:
// default: 52 high, everywhere on the site.
// small: 46 high, for the denser screens of the dashboard.
// nav: 40 high, for the bars of the dashboard, the round social buttons in the footer and the dashed add buttons at the
// end of a row of people.
// compact: 36 high with small type and square corners, without lifting: for a narrow panel full of fields, such as the
// page editor's. Keyboard focus looks like the pointer on it.
export type ButtonSize = 'default' | 'small' | 'nav' | 'compact';

// A Button takes everything a clickable thing takes (url, disabled, onClick, ariaLabel, …) plus these.
export type ButtonProps = InteractiveProps & {
	// How the button looks (see ButtonVariant). Defaults to primary.
	variant?: ButtonVariant;
	// How tall the button is (see ButtonSize). Defaults to default.
	size?: ButtonSize;
	// Where the icon goes: start (before the text, as on a back button) or end. Defaults to end.
	// A button with an icon and no `value` becomes a round icon button, which then needs an ariaLabel.
	iconPosition?: 'start' | 'end';
	// Stretches the button to the full width of its container. Defaults to false.
	isWide?: boolean;
};

// Base UI (the library behind Menu and Modal) can render a trigger as a Button and passes its own
// attributes along (id, aria-haspopup, keyboard handlers), so all HTML attributes stay allowed here.
// The text always comes from `value`, never from children.
type ButtonElementProps = ButtonProps & HTMLAttributes<HTMLElement> & { children?: never };

// On hover and keyboard focus the button lifts a little; keyboard focus adds a ring around it. A toggle button that is
// switched on (ariaPressed) is filled in the selected colour.
const Button = ({
	variant = 'primary',
	size = 'default',
	icon,
	iconPosition = 'end',
	isWide = false,
	value,
	className,
	...rest
}: ButtonElementProps) => {
	const isIconOnly = Boolean(icon) && !value;

	return (
		<Interactive
			className={classNames(
				'button',
				`is-${variant}`,
				size !== 'default' && `is-${size}`,
				isIconOnly && 'is-icon-only',
				isWide && 'is-wide',
				className,
			)}
			{...rest}
		>
			{icon && iconPosition === 'start' && <Icon name={icon} />}
			{value}
			{icon && iconPosition === 'end' && <Icon name={icon} />}
		</Interactive>
	);
};

export default Button;
