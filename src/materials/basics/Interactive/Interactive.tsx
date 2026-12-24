'use client';

// 'use client' makes this component also run in the browser: it handles clicks and vibrates the phone (useHaptics).

import Link from 'next/link';
import { useRef, type FocusEvent, type HTMLAttributes, type MouseEvent, type PointerEvent, type Ref } from 'react';

import { useHaptics } from '@/hooks/useHaptics';
import { useHoldMove } from '@/hooks/useLeaveGuard';
import { usePagePrefetch } from '@/hooks/usePagePrefetch';
import { usePageTransition } from '@/hooks/usePageTransition';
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
	// A link someone paid for, such as a partner's in a paid partnership: search engines are told so (rel="sponsored").
	// Links that leave the site only. Defaults to false.
	isSponsored?: boolean;
	// Keeps the scroll position when a link opens a page on this site, instead of jumping to the top. Defaults to false.
	isScrollKept?: boolean;
	// The <button> type when there is no url. Defaults to 'button', so it never submits a form by accident.
	type?: 'button' | 'submit' | 'reset';
	// Blocks the click and the navigation. Defaults to false.
	disabled?: boolean;
	// Blocks the click like `disabled` while what an earlier click started still runs (a save), but keeps the keyboard
	// focus. Defaults to false.
	isPending?: boolean;
	// An icon. Interactive itself then shows only the icon, and `value` becomes the name a screen reader reads out;
	// Button, Link and Pill show it beside their text.
	icon?: IconName;
	// The visible text; with an icon on Interactive itself, only a screen reader reads it.
	value?: string;
	// The accessible name, needed when an icon replaces the text.
	ariaLabel?: string;
	// For a trigger that opens a menu or panel: whether it is open now.
	ariaExpanded?: boolean;
	// Marks the current one: the link to the page you are on ('page'), or the open item of a list ('true').
	ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true';
	// For a toggle button: whether it is switched on. Not allowed on a link.
	ariaPressed?: boolean;
	// What happens on a click. It is not called while `disabled` or `isPending` is on.
	onClick?: (event: MouseEvent<HTMLElement>) => void;
	// Extra class names on the root element, for the consumer's own styling.
	className?: string;
};

// Base UI (the library behind Menu and Modal) can render a trigger as this component through
// its `render` prop and passes its own attributes along (id, role, keyboard handlers). That is why the
// full set of HTML attributes stays allowed here. In React 19 `ref` is an ordinary prop (no forwardRef needed): Base UI
// passes one to find the trigger on the page.
type InteractiveElementProps = InteractiveProps & HTMLAttributes<HTMLElement> & { ref?: Ref<HTMLButtonElement | HTMLAnchorElement> };

// How long a mouse or pen rests on a link before its page's data is fetched ahead: long enough that moving across a list
// asks nothing. A finger asks the moment it touches the link, because a phone has no pointer that rests.
const PREFETCH_DELAY_MS = 100;

// Whether an address may become a link: a path on this site, http(s), mailto: or tel:. Anything else
// (javascript:, data:) could run code when clicked, so it is refused. Browsers ignore spaces and control
// characters inside a scheme ("java\nscript:" still runs), so those are stripped before checking.
const isSafeHref = (address: string): boolean => {
	const scheme = address.replace(/[\u0000- ]/g, '').match(/^[a-z][a-z0-9+.-]*:/i)?.[0].toLowerCase();

	return !scheme || ['http:', 'https:', 'mailto:', 'tel:'].includes(scheme);
};

/**
 * Interactive is the one definition of "something you can click": it picks the right element (`<button>`, `<Link>` or
 * `<a>`) from the url, refuses unsafe links and gives a small vibration on phones that support it. A link to a page of
 * this site asks for that page's data ahead when the pointer rests on it, a finger touches it or it gets the focus
 * (usePagePrefetch), and in the dashboard opens that page with the page transition (usePageTransition), unless a page
 * with changes that are not saved asks first (useLeaveGuard). It has no layout of its own: Button, Link, Pill and the
 * rows, tiles and chips built on it give it theirs; only an icon on its own is centred.
 */
const Interactive = ({
	url,
	target,
	download,
	isSponsored = false,
	isScrollKept = false,
	type = 'button',
	disabled = false,
	isPending = false,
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
	const prefetchPage = usePagePrefetch();
	const startPageTransition = usePageTransition();
	const holdMove = useHoldMove();
	const prefetchTimer = useRef<number>(undefined);
	// The link that was clicked, for the page transition, which Next.js only gives a way to stop its own navigation.
	const clickedLink = useRef<HTMLElement>(undefined);

	const handleClick = (event: MouseEvent<HTMLElement>) => {
		if (disabled || isPending) {
			event.preventDefault();
			return;
		}

		playHaptic();
		onClick?.(event);
	};

	// An unsafe link renders as a plain button instead, so it can never be followed.
	const href = url && isSafeHref(url) ? url : undefined;
	const isExternal = Boolean(href) && (target === '_blank' || /^https?:\/\//.test(href ?? ''));
	const rootClassName = classNames('interactive', icon && 'is-icon', className);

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
				className={rootClassName}
				disabled={disabled}
				// A pending button keeps the keyboard focus, which `disabled` would move to the page, so a screen reader
				// hears that it cannot be pressed now through aria-disabled.
				aria-disabled={isPending || undefined}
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
				// (noreferrer); a paid one says so to search engines (sponsored).
				rel={isSponsored ? 'sponsored noopener noreferrer' : 'noopener noreferrer'}
				download={download}
				className={rootClassName}
				aria-disabled={disabled || isPending || undefined}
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

	// A link to a page of this site asks for that page's data ahead. Base UI may pass its own handlers for these events
	// (rest), so they are called too.
	const handlePointerEnter = (event: PointerEvent<HTMLElement>) => {
		rest.onPointerEnter?.(event);

		if (event.pointerType === 'touch') {
			return;
		}

		prefetchTimer.current = window.setTimeout(() => prefetchPage(href), PREFETCH_DELAY_MS);
	};

	const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
		rest.onPointerDown?.(event);

		if (event.pointerType === 'touch') {
			prefetchPage(href);
		}
	};

	const handlePointerLeave = (event: PointerEvent<HTMLElement>) => {
		rest.onPointerLeave?.(event);
		window.clearTimeout(prefetchTimer.current);
	};

	const handleFocus = (event: FocusEvent<HTMLElement>) => {
		rest.onFocus?.(event);
		prefetchPage(href);
	};

	// Next.js calls the link's onClick before onNavigate, so the link is known by then.
	const handleLinkClick = (event: MouseEvent<HTMLElement>) => {
		clickedLink.current = event.currentTarget;
		handleClick(event);
	};

	// In the dashboard a page with changes that are not saved holds the move back and asks first (useLeaveGuard);
	// otherwise the page transition navigates instead of the link (usePageTransition). Next.js calls this only for a
	// navigation it makes itself, so a click with ⌘ or Ctrl still opens a new tab.
	const handleNavigate = (event: { preventDefault: () => void }) => {
		if (holdMove(href, isScrollKept)) {
			event.preventDefault();
			return;
		}

		if (clickedLink.current && startPageTransition(href, clickedLink.current, isScrollKept)) {
			event.preventDefault();
		}
	};

	// A path on this site: Next.js <Link> loads the next page in the browser, without reloading the whole site.
	return (
		<Link
			ref={ref as Ref<HTMLAnchorElement>}
			href={href}
			target={target}
			download={download}
			scroll={!isScrollKept}
			className={rootClassName}
			aria-disabled={disabled || isPending || undefined}
			aria-label={ariaLabel}
			aria-expanded={ariaExpanded}
			aria-current={ariaCurrent}
			tabIndex={disabled ? -1 : undefined}
			onClick={handleLinkClick}
			{...rest}
			onPointerEnter={handlePointerEnter}
			onPointerDown={handlePointerDown}
			onPointerLeave={handlePointerLeave}
			onFocus={handleFocus}
			onNavigate={handleNavigate}
		>
			{content}
		</Link>
	);
};

export default Interactive;
