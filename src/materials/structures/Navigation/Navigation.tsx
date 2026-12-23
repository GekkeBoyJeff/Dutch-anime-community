'use client';

// Navigation is the site's top bar above the page, which comes back when the page scrolls up (SiteFrame): the logo and
// name, the pages, and "Inloggen" ("Dashboard" for whoever is signed in), "Steun DAC" and "Word lid". On the desktop the
// pages sit in a white pill (a page with a menu opens it on hover, click, tap, Enter or Space). On a phone and a tablet
// a white round button with a hamburger opens them in the white panel (MenuPanel), in place of the page; a tablet uses
// a second column for the pages of one group.

// 'use client' makes this component also run in the browser: which menu is open is React state, it reads the current
// address (usePathname) to close a desktop menu when the visitor goes to another page, the screen width to pick the
// buttons at the foot of the phone and tablet menu, and whether the visitor is signed in. Which item is current comes
// in with the data (isActive); whether a link is the very page you are on is read from the address.
import { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useIsSignedIn } from '@/hooks/useIsSignedIn';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';
import MenuFeatured from '@/materials/components/MenuFeatured/MenuFeatured';
import MenuPanel, { isCurrentPage } from '@/materials/components/MenuPanel/MenuPanel';
import type { MenuPanelGroup, MenuPanelItem } from '@/materials/components/MenuPanel/MenuPanel';

// A link: its text and where it goes.
export type NavLink = {
	// The link text, e.g. "Naar de agenda".
	value: string;
	// Where the link goes.
	url: string;
};

// The logo and name on the left of the bar. Both link to the home page.
export type NavBrand = {
	// The name next to the logo, on two lines.
	title: string;
	// The address of the logo image.
	src: string;
};

export type NavigationProps = {
	// The logo and name on the left.
	brand: NavBrand;
	// The pages in the bar, in order: a page with a menu opens it from the bar on the desktop. On a phone and a tablet
	// they are the rows of the menu. Defaults to none.
	items?: MenuPanelItem[];
	// The sign-in link: on the desktop beside the buttons, in the phone and tablet menu at the foot. Defaults to none.
	login?: NavLink;
	// The link in the place of the sign-in link for whoever is signed in, e.g. "Dashboard". Defaults to none.
	dashboard?: NavLink;
	// The outline button beside the main one, e.g. "Steun DAC"; on a phone it moves to the foot of the menu. Defaults
	// to none.
	support?: NavLink;
	// The main button, e.g. "Word lid". Defaults to none.
	action?: NavLink;
};

type NavigationLabelProps = {
	// The page name, e.g. "Regels en veiligheid".
	value: string;
};

type NavigationDropdownProps = {
	// The pages and the featured block to show.
	menu: MenuPanelGroup;
	// Whether the menu is shown (is-open).
	isOpen: boolean;
	// Lines the menu up with the right edge of its page instead of the left, so it stays on screen (is-end).
	isEnd: boolean;
};

type NavigationPillProps = {
	// The pages in the bar, in order.
	items: MenuPanelItem[];
};

// A mouse opens a menu after resting on its page a moment, and closes it a moment after leaving, so crossing the
// gap to the menu or brushing past a page does not flicker it.
const HOVER_OPEN_DELAY_MS = 80;
const HOVER_CLOSE_DELAY_MS = 200;

// The place of an item in its list, which the stylesheet reads to let the items rise in one after the other.
const getStaggerStyle = (index: number) => ({ '--navigation-index': index }) as CSSProperties;

// The name of a page in a menu, with the dot in front of it. While its link waits for the page to come in, the dot
// pulses (is-pending); a page that was loaded beforehand opens at once and never shows it. useLinkStatus only works
// inside the link, which is why this is a component of its own.
const NavigationLabel = ({ value }: NavigationLabelProps) => {
	const { pending } = useLinkStatus();

	return <span className={classNames('navigation-label', pending && 'is-pending')}>{value}</span>;
};

// The menu of a page in the desktop bar: its pages and its featured block. It is always in the page and shown with
// is-open, so the stylesheet can fade it in and out.
const NavigationDropdown = ({ menu, isOpen, isEnd }: NavigationDropdownProps) => {
	return (
		<div
			className={classNames('navigation-dropdown', isEnd && 'is-end', isOpen && 'is-open')}
			data-colorset="white"
		>
			<ul className="navigation-dropdown-links">
				{menu.items.map((link, index) => (
					<li
						key={link.url}
						className="navigation-dropdown-item"
						style={getStaggerStyle(index)}
					>
						<Interactive
							url={link.url}
							ariaCurrent={link.isActive ? 'page' : undefined}
						>
							<NavigationLabel value={link.value} />
							<span className="body is-small navigation-dropdown-description">{link.text}</span>
						</Interactive>
					</li>
				))}
			</ul>
			{menu.featured && (
				<MenuFeatured {...menu.featured} />
			)}
		</div>
	);
};

// The pages of the desktop bar, in a white pill. A page with a menu is a link plus a chevron: its menu opens on hover,
// click, tap, Enter or Space, and closes on Escape and on a press anywhere outside the pill.
const NavigationPill = ({ items }: NavigationPillProps) => {
	const [openDropdown, setOpenDropdown] = useState<string | null>(null);
	const pathname = usePathname();
	const [previousPathname, setPreviousPathname] = useState(pathname);
	const pillRef = useRef<HTMLElement | null>(null);
	const hoverTimerRef = useRef<number | undefined>(undefined);
	const pointerTypeRef = useRef('');

	// A new page has come in: an open menu fades out. Setting state during the render, when the address changed, is
	// React's way to follow a new value without an extra effect.
	if (pathname !== previousPathname) {
		setPreviousPathname(pathname);
		setOpenDropdown(null);
	}

	const handleItemPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
		pointerTypeRef.current = event.pointerType;
	};

	const handleItemPointerEnter = (event: ReactPointerEvent<HTMLElement>, label: string) => {
		if (event.pointerType !== 'mouse') {
			return;
		}

		window.clearTimeout(hoverTimerRef.current);
		hoverTimerRef.current = window.setTimeout(() => setOpenDropdown(label), HOVER_OPEN_DELAY_MS);
	};

	const handleItemPointerLeave = (event: ReactPointerEvent<HTMLElement>, label: string) => {
		if (event.pointerType !== 'mouse') {
			return;
		}

		window.clearTimeout(hoverTimerRef.current);
		hoverTimerRef.current = window.setTimeout(
			() => setOpenDropdown((openLabel) => (openLabel === label ? null : openLabel)),
			HOVER_CLOSE_DELAY_MS,
		);
	};

	// A mouse click keeps its menu open, because hovering already opened it. A tap opens or closes it, and so do Enter
	// and Space: their click has detail 0, even when the mouse was used before.
	const handleToggleDropdown = (event: ReactMouseEvent<HTMLElement>, label: string) => {
		window.clearTimeout(hoverTimerRef.current);

		if (pointerTypeRef.current === 'mouse' && event.detail > 0) {
			setOpenDropdown(label);
		} else {
			setOpenDropdown(openDropdown === label ? null : label);
		}
	};

	useEffect(() => {
		if (!openDropdown) {
			return;
		}

		const closeOnOutsidePress = (event: PointerEvent) => {
			if (!pillRef.current?.contains(event.target as Node)) {
				setOpenDropdown(null);
			}
		};

		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== 'Escape') {
				return;
			}

			// A focused link in the menu disappears with it, which would drop the focus to the start of the page, so it goes
			// back to the chevron of that menu.
			const focusedDropdown = document.activeElement?.closest('.navigation-dropdown');
			focusedDropdown?.closest('.navigation-item')?.querySelector<HTMLElement>('.navigation-link-toggle')?.focus();
			setOpenDropdown(null);
		};

		document.addEventListener('pointerdown', closeOnOutsidePress);
		document.addEventListener('keydown', closeOnEscape);

		return () => {
			document.removeEventListener('pointerdown', closeOnOutsidePress);
			document.removeEventListener('keydown', closeOnEscape);
		};
	}, [openDropdown]);

	return (
		<nav
			ref={pillRef}
			className="navigation-pill"
			aria-label="Hoofdmenu"
		>
			<ul className="navigation-pill-list">
				{items.map((item, index) => {
					const { menu } = item;
					const isActive = item.isActive === true;
					const isDropdownOpen = openDropdown === item.value;

					return (
						<li
							key={item.value}
							className="navigation-item"
							onPointerEnter={menu ? (event) => handleItemPointerEnter(event, item.value) : undefined}
							onPointerLeave={menu ? (event) => handleItemPointerLeave(event, item.value) : undefined}
							onPointerDown={menu ? handleItemPointerDown : undefined}
						>
							{!menu && (
								<Interactive
									url={item.url}
									value={item.value}
									ariaCurrent={isActive ? 'page' : undefined}
								/>
							)}

							{menu && (
								<span className={classNames('navigation-link', 'has-menu', isActive && 'is-active', isDropdownOpen && 'is-open')}>
									<Interactive
										url={item.url}
										className="navigation-link-page"
										value={item.value}
										ariaCurrent={isCurrentPage(item.url, pathname) ? 'page' : undefined}
									/>
									<Interactive
										className="navigation-link-toggle"
										icon="chevron-down"
										value={`Pagina's onder ${item.value}`}
										ariaExpanded={isDropdownOpen}
										onClick={(event) => handleToggleDropdown(event, item.value)}
									/>
								</span>
							)}

							{menu && (
								<NavigationDropdown
									menu={menu}
									isOpen={isDropdownOpen}
									isEnd={index >= items.length / 2}
								/>
							)}
						</li>
					);
				})}
			</ul>
		</nav>
	);
};

const Navigation = ({
	brand,
	items = [],
	login,
	dashboard,
	support,
	action,
}: NavigationProps) => {
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const isPhone = useMediaQuery(PHONE_QUERY);
	// Known a moment after the page has drawn, since the page was built for a visitor who is not signed in. The desktop
	// bar therefore also holds the words of the other link, invisible, so it keeps its width when the two swap. Only
	// words and no second link, because Next.js loads every link's page ahead once it is on screen.
	const isSignedIn = useIsSignedIn();
	const accountLink = isSignedIn ? dashboard : login;
	const otherAccountLink = isSignedIn ? login : dashboard;
	// The buttons at the foot of the phone and tablet menu: "Steun DAC" only on a phone, where the bar has no room for
	// it, and the sign-in link.
	const menuActions: ButtonProps[] = [];

	if (support && isPhone) {
		menuActions.push({
			url: support.url,
			value: support.value,
			variant: 'outline',
		});
	}

	if (accountLink) {
		menuActions.push({
			url: accountLink.url,
			value: accountLink.value,
			variant: 'secondary',
		});
	}

	return (
		<header
			className={classNames('navigation', isMenuOpen && 'is-open')}
			data-colorset="secondary"
		>
			<div className="navigation-bar">
				<Interactive
					url="/"
					ariaLabel={brand.title}
				>
					<Media
						variant="plain"
						src={brand.src}
						alt=""
						size={{
							default: 40,
							desktop: 48,
						}}
						ratio="1by1"
						mode="fit"
					/>
					<span
						className="navigation-wordmark"
						aria-hidden="true"
					>
						{brand.title}
					</span>
				</Interactive>

				{items.length > 0 && <NavigationPill items={items} />}

				<div className="navigation-end">
					{accountLink && (
						<span className="navigation-sign-in">
							<Link
								url={accountLink.url}
								value={accountLink.value}
							/>
							{otherAccountLink && (
								<span
									className="navigation-sign-in-reserve"
									aria-hidden="true"
								>
									{otherAccountLink.value}
								</span>
							)}
						</span>
					)}
					{support && (
						<Button
							url={support.url}
							variant="outline"
							value={support.value}
							className="navigation-support"
						/>
					)}
					{action && (
						<Button
							url={action.url}
							value={action.value}
							icon="arrow-up-right"
						/>
					)}
					{items.length > 0 && (
						<Button
							variant="secondary"
							icon={isMenuOpen ? 'close' : 'menu'}
							ariaLabel={isMenuOpen ? 'Sluiten' : 'Menu'}
							ariaExpanded={isMenuOpen}
							aria-controls="navigation-menu"
							onClick={() => setIsMenuOpen(!isMenuOpen)}
							className="navigation-toggle"
						/>
					)}
				</div>
			</div>

			<MenuPanel
				id="navigation-menu"
				open={isMenuOpen}
				onClose={() => setIsMenuOpen(false)}
				items={items}
				actions={menuActions}
			/>
		</header>
	);
};

export default Navigation;
