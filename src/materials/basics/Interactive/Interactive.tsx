'use client';

// Interactive is the one definition of "something you can click": it picks the right element (<button>, <Link> or <a>)
// from the url, refuses unsafe links and gives a small vibration on phones that support it.

// 'use client' makes this component also run in the browser: it handles clicks and vibrates the phone (useHaptics).

import Link from 'next/link';
import type { HTMLAttributes, MouseEvent, Ref } from 'react';

import { useHaptics } from '@/hooks/useHaptics';
import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// The props every clickable thing shares. Button, Link and Pill build on this type.
export type InteractiveProps = {
	// Where it goes. Without a url it is a <button>; a path on this site becomes a Next.js <Link>;
	// an http(s) address or target="_blank" becomes a normal <a> that leaves the site.
	url?: string;
	// The <a> target, e.g. "_blank" to open a new tab.
	target?: string;
	// Asks the browser to download the file instead of opening it (links only). Defaults to false.
	download?: boolean;
	// The <button> type when there is no url. Defaults to 'button', so it never submits a form by accident.
	type?: 'button' | 'submit' | 'reset';
	// Blocks the click and the navigation. Defaults to false.
	disabled?: boolean;
	// Shows only this icon; `value` then becomes the name a screen reader reads out.
	icon?: IconName;
	// The visible text, or with an icon the hidden accessible name.
	value?: string;
	// The accessible name, needed when an icon replaces the text.
	ariaLabel?: string;
	// For a trigger that opens a menu or panel: whether it is open now.
	ariaExpanded?: boolean;
	// Marks the link to the page you are on (usually 'page').
	ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time';
	// For a toggle button: whether it is switched on. Not allowed on a link.
	ariaPressed?: boolean;
	// What happens on a click. It is not called while `disabled` is on.
	onClick?: (event: MouseEvent<HTMLElement>) => void;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Base UI (the library behind Menu and Modal) can render a trigger as this component through
// its `render` prop and passes its own attributes along (id, role, keyboard handlers). That is why the
// full set of HTML attributes stays allowed here. In React 19 `ref` is an ordinary prop (no forwardRef needed): Base UI
// passes one to find the trigger on the page.
type InteractiveElementProps = InteractiveProps & HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLButtonElement | HTMLAnchorElement> };

// Whether an address may become a link: a path on this site, http(s), mailto: or tel:. Anything else
// (javascript:, data:) could run code when clicked, so it is refused. Browsers ignore spaces and control
// characters inside a scheme ("java\nscript:" still runs), so those are stripped before checking.
const isSafeHref = (address: string): boolean => {
	const scheme = address.replace(/[\u0000- ]/g, '').match(/^[a-z][a-z0-9+.-]*:/i)?.[0].toLowerCase();

	return !scheme || ['http:', 'https:', 'mailto:', 'tel:'].includes(scheme);
};

const Interactive = ({
	url,
	target,
	download,
	type = 'button',
	disabled = false,
	icon,
	value,
	className,
	ariaLabel,
	ariaExpanded,
	ariaCurrent,
	ariaPressed,
	onClick,
	children,
	ref,
	...rest
}: InteractiveElementProps) => {
	const { playHaptic } = useHaptics();

	const handleClick = (event: MouseEvent<HTMLElement>) => {
		if (disabled) {
			event.preventDefault();
			return;
		}

		playHaptic();
		onClick?.(event);
	};

	// An unsafe link renders as a plain button instead, so it can never be followed.
	const href = url && isSafeHref(url) ? url : undefined;
	const isExternal = Boolean(href) && (target === '_blank' || /^https?:\/\//.test(href ?? ''));

	const content = icon ? (
		<>
			<Icon name={icon} />
			{value && <VisuallyHidden value={value} />}
		</>
	) : (
		value ?? children
	);

	if (!href) {
		return (
			<button
				ref={ref as Ref<HTMLButtonElement>}
				type={type}
				className={classNames('interactive', className)}
				disabled={disabled}
				aria-label={ariaLabel}
				aria-expanded={ariaExpanded}
				aria-current={ariaCurrent}
				aria-pressed={ariaPressed}
				onClick={handleClick}
				{...rest}
			>
				{content}
			</button>
		);
	}

	if (isExternal) {
		return (
			<a
				ref={ref as Ref<HTMLAnchorElement>}
				// Without an href a disabled link cannot be focused or followed; aria-disabled alone would not stop that.
				href={disabled ? undefined : href}
				target={target}
				// A link that leaves the site cannot reach back into this page (noopener) or see where it came from
				// (noreferrer).
				rel="noopener noreferrer"
				download={download}
				className={classNames('interactive', className)}
				aria-disabled={disabled || undefined}
				aria-label={ariaLabel}
				aria-expanded={ariaExpanded}
				aria-current={ariaCurrent}
				tabIndex={disabled ? -1 : undefined}
				onClick={handleClick}
				{...rest}
			>
				{content}
			</a>
		);
	}

	// A path on this site: Next.js <Link> loads the next page in the browser, without reloading the whole site.
	return (
		<Link
			ref={ref as Ref<HTMLAnchorElement>}
			href={href}
			target={target}
			download={download}
			className={classNames('interactive', className)}
			aria-disabled={disabled || undefined}
			aria-label={ariaLabel}
			aria-expanded={ariaExpanded}
			aria-current={ariaCurrent}
			tabIndex={disabled ? -1 : undefined}
			onClick={handleClick}
			{...rest}
		>
			{content}
		</Link>
	);
};

export default Interactive;
