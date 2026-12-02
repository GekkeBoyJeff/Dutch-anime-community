'use client';

// Navigation is the site's top bar above the page, staying at the top while the page scrolls: the logo and name, the
// pages, and "Inloggen", "Steun DAC" and "Word lid". On the desktop the pages sit in a white pill (a page with a menu
// opens it on hover, click, tap, Enter or Space). On a phone and a tablet a white round button with a hamburger opens
// them in the white panel, in place of the page; a tablet uses a second column for the pages of one group.

// 'use client' makes this component also run in the browser: which menu is open is React state, and it reads the
// current address (usePathname) to close the menu when the visitor goes to another page. Which item is current comes in
// with the data (isActive).
import { usePathname } from 'next/navigation';
import { type AnimationEvent as ReactAnimationEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { breakpoints } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useOverlay } from '@/hooks/useOverlay';
import { classNames } from '@/lib/classNames';
import Avatar from '@/materials/basics/Avatar/Avatar';
import type { AvatarProps } from '@/materials/basics/Avatar/Avatar';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Link from '@/materials/basics/Link/Link';
import Media from '@/materials/basics/Media/Media';

// A page in a page's menu, with one line of explanation under its name.
export type NavMenuLink = {
	// The page name, e.g. "Regels en veiligheid".
	value: string;
	// One line under the name, e.g. "De huisregels en hoe je iets meldt".
	text: string;
	// Where the link goes.
	url: string;
	// Whether the visitor is on this page or on a page under it: the link is marked (is-active). Defaults to false.
	isActive?: boolean;
};

// A link: its text and where it goes.
export type NavLink = {
	// The link text, e.g. "Naar de agenda".
	value: string;
	// Where the link goes.
	url: string;
};

// The highlighted block beside the links of a page's menu, e.g. the weekly watchparty or the team.
export type NavFeatured = {
	// A small picture at the top, e.g. Amelia. Decorative, so it has no alt text. Defaults to none.
	imageUrl?: string;
	// A row of faces, each a member's photo or Amelia without one (see AvatarProps), e.g. the team. Defaults to none.
	faces?: AvatarProps[];
	// The small line above the title, e.g. "Elke vrijdag · 20:00".
	caption: string;
	// The title, e.g. "Watchparty in #cinema".
	title: string;
	// One sentence under the title. Defaults to none.
	text?: string;
	// The link at the bottom, e.g. "Naar de agenda". Defaults to none.
	action?: NavLink;
};

// The menu of a page in the bar: the pages under it and a featured block.
export type NavMenu = {
	// The pages in the menu, in order.
	items: NavMenuLink[];
	// The highlighted block beside the links. Defaults to none.
	featured?: NavFeatured;
};

// A page in the bar.
export type NavItem = {
	// The page name, e.g. "Agenda".
	value: string;
	// One line under the name in the phone and tablet menu, e.g. "Meetups, online avonden en de cons". Defaults to none.
	text?: string;
	// Where the page is. With a menu, the item opens its menu instead of going there.
	url: string;
	// The pages under this one: opened from the bar on the desktop, in place on a phone and in the second column on a
	// tablet. Defaults to none: the item is a plain link.
	menu?: NavMenu;
	// Whether this item is the current one: it is marked (is-active) and read out as the current page. Defaults to
	// false.
	isActive?: boolean;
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
	// The pages in the bar, in order. On a phone and a tablet they are the rows of the menu. Defaults to none.
	items?: NavItem[];
	// The sign-in link: on the desktop beside the buttons, in the phone and tablet menu at the foot. Defaults to none.
	login?: NavLink;
	// The outline button beside the main one, e.g. "Steun DAC"; on a phone it moves to the foot of the menu. Defaults
	// to none.
	support?: NavLink;
	// The main button, e.g. "Word lid". Defaults to none.
	action?: NavLink;
};

type NavigationFeaturedProps = {
	// The featured block to show.
	featured: NavFeatured;
};

// A mouse opens a menu after resting on its page a moment, and closes it a moment after leaving, so crossing the
// gap to the menu or brushing past a page does not flicker it.
const HOVER_OPEN_DELAY_MS = 80;
const HOVER_CLOSE_DELAY_MS = 200;

// Below the tablet width the groups open in place; from there they show in a second column.
const PHONE_QUERY = `not all and (min-width: ${breakpoints.tablet})`;

// The featured block of a page's menu on the desktop: a picture or faces, a caption, a title and a link.
const NavigationFeatured = ({ featured }: NavigationFeaturedProps) => {
	return (
		<div className="navigation-featured">
			{featured.imageUrl && (
				<Media
					variant="plain"
					src={featured.imageUrl}
					alt=""
					size={96}
					ratio="1by1"
					className="navigation-featured-image"
				/>
			)}
			{featured.faces && (
				<span
					className="navigation-featured-faces"
					aria-hidden="true"
				>
					{featured.faces.map((face, index) => (
						<Avatar
							// The faces have no id of their own and never change order.
							key={index}
							src={face.src}
							size={40}
						/>
					))}
				</span>
			)}
			<div className="navigation-featured-text">
				<p className="body is-caption navigation-featured-caption">{featured.caption}</p>
				<p className="navigation-featured-title">{featured.title}</p>
				{featured.text && (
					<p className="body is-small navigation-featured-description">{featured.text}</p>
				)}
				{featured.action && (
					<Link
						url={featured.action.url}
						value={featured.action.value}
						icon="arrow-right"
						className="navigation-featured-link"
					/>
				)}
			</div>
		</div>
	);
};

const Navigation = ({
	brand,
	items = [],
	login,
	support,
	action,
}: NavigationProps) => {
	const [isMenuOpen, setIsMenuOpen] = useState(false);
	const [isMenuClosing, setIsMenuClosing] = useState(false);
	const [openDropdown, setOpenDropdown] = useState<string | null>(null);
	const [openRow, setOpenRow] = useState<string | null>(null);
	const [isListCut, setIsListCut] = useState(false);
	const pathname = usePathname();
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [previousPathname, setPreviousPathname] = useState(pathname);
	const headerRef = useRef<HTMLElement | null>(null);
	const pillRef = useRef<HTMLElement | null>(null);
	const hoverTimerRef = useRef<number | undefined>(undefined);
	const pointerTypeRef = useRef('');

	// Close the menus when the route changes, so the new page shows. Setting state during render is React's pattern
	// for resetting on a prop change; it saves an effect and a second render.
	if (pathname !== previousPathname) {
		setPreviousPathname(pathname);
		setIsMenuOpen(false);
		setIsMenuClosing(false);
		setOpenDropdown(null);
	}

	// Closing plays the opening backwards: the white panel folds up, then the cream behind it fades, and the menu goes
	// when that fade ends (handleMenuAnimationEnd). Under "reduce motion" the fade lasts a moment, so the menu goes at once.
	const handleCloseMenu = () => {
		if (!isMenuOpen) {
			return;
		}

		setIsMenuOpen(false);
		setIsMenuClosing(true);
	};

	// The menu opens with the group of the page you are on already open, so you see where you are. On a tablet the second
	// column always shows a group: without one of your own, the first.
	const handleToggleMenu = () => {
		if (isMenuOpen) {
			handleCloseMenu();
			return;
		}

		const currentGroup = items.find((item) => item.menu?.items.some((link) => link.isActive));
		const firstGroup = items.find((item) => item.menu);
		const groupToOpen = isPhone ? currentGroup : currentGroup ?? firstGroup;
		setOpenRow(groupToOpen ? groupToOpen.value : null);
		setIsMenuClosing(false);
		setIsMenuOpen(true);
	};

	const handleMenuAnimationEnd = (event: ReactAnimationEvent<HTMLElement>) => {
		if (event.target === event.currentTarget && event.animationName === 'navigation-fade-out') {
			setIsMenuClosing(false);
		}
	};

	// On a phone a tap on a group opens or closes it in place; on a tablet it shows that group in the second column.
	const toggleRow = (label: string) => {
		if (!isPhone) {
			setOpenRow(label);
			return;
		}

		setOpenRow(openRow === label ? null : label);
	};

	const shownGroup = items.find((item) => item.value === openRow && item.menu);

	// On a phone the foot of the menu stays put and the card with the list scrolls above it; while the list runs on
	// under the foot, the foot gets a soft edge. It is measured again when the list scrolls and when a group has
	// finished opening or closing, because only then does the list have its full height.
	const measureList = (list: HTMLElement | null) => {
		setIsListCut(list !== null && list.scrollTop + list.clientHeight < list.scrollHeight - 1);
	};

	// A click with the mouse that is already hovering keeps its menu open; a tap, Enter or Space (a click with detail
	// 0) opens or closes it.
	const toggleDropdown = (event: ReactMouseEvent<HTMLElement>, label: string) => {
		window.clearTimeout(hoverTimerRef.current);

		if (pointerTypeRef.current === 'mouse' && event.detail > 0) {
			setOpenDropdown(label);
		} else {
			setOpenDropdown(openDropdown === label ? null : label);
		}
	};

	const rememberPointerType = (event: ReactPointerEvent<HTMLElement>) => {
		pointerTypeRef.current = event.pointerType;
	};

	const openOnHover = (event: ReactPointerEvent<HTMLElement>, label: string) => {
		if (event.pointerType !== 'mouse') {
			return;
		}

		window.clearTimeout(hoverTimerRef.current);
		hoverTimerRef.current = window.setTimeout(() => setOpenDropdown(label), HOVER_OPEN_DELAY_MS);
	};

	const closeAfterHover = (event: ReactPointerEvent<HTMLElement>, label: string) => {
		if (event.pointerType !== 'mouse') {
			return;
		}

		window.clearTimeout(hoverTimerRef.current);
		hoverTimerRef.current = window.setTimeout(
			() => setOpenDropdown((openLabel) => (openLabel === label ? null : openLabel)),
			HOVER_CLOSE_DELAY_MS,
		);
	};

	// While the phone and tablet menu is open, the page behind it cannot scroll and Escape closes it.
	useOverlay(isMenuOpen, handleCloseMenu);

	// The phone and tablet menu starts where the white panel that holds the page starts, right under the bar. The bar's
	// place on screen depends on the scroll, so it is measured when the menu opens; the stylesheet reads it as
	// --navigation-bottom. useLayoutEffect runs before the browser paints, so the menu never shows in the wrong place.
	useLayoutEffect(() => {
		const header = headerRef.current;

		if (isMenuOpen && header) {
			header.style.setProperty('--navigation-bottom', `${header.getBoundingClientRect().bottom}px`);
			measureList(header.querySelector('.navigation-list'));
		}
	}, [isMenuOpen, openRow]);

	// An open desktop menu closes on Escape and on a press anywhere outside the pill.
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
			if (event.key === 'Escape') {
				setOpenDropdown(null);
			}
		};

		document.addEventListener('pointerdown', closeOnOutsidePress);
		document.addEventListener('keydown', closeOnEscape);

		return () => {
			document.removeEventListener('pointerdown', closeOnOutsidePress);
			document.removeEventListener('keydown', closeOnEscape);
		};
	}, [openDropdown]);

	// While the phone and tablet menu is open, Tab stays in the bar and the menu. Closing it returns focus to where it was.
	useEffect(() => {
		const header = headerRef.current;

		if (!isMenuOpen || !header) {
			return;
		}

		const previouslyFocused = document.activeElement as HTMLElement | null;
		// The links of a closed group are still in the page (so the group can slide open), but inert: they are skipped.
		const findVisibleFocusables = () => Array.from(header.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
			.filter((element) => element.getClientRects().length > 0 && !element.closest('[inert]'));

		header.querySelector<HTMLElement>('.navigation-list a, .navigation-list button')?.focus();

		const keepFocusInMenu = (event: KeyboardEvent) => {
			if (event.key !== 'Tab') {
				return;
			}

			const focusables = findVisibleFocusables();
			const firstElement = focusables[0];
			const lastElement = focusables[focusables.length - 1];

			if (!firstElement || !lastElement) {
				return;
			}

			const focused = document.activeElement;
			const isOutsideMenu = !header.contains(focused);

			if (event.shiftKey && (focused === firstElement || isOutsideMenu)) {
				event.preventDefault();
				lastElement.focus();
			} else if (!event.shiftKey && (focused === lastElement || isOutsideMenu)) {
				event.preventDefault();
				firstElement.focus();
			}
		};

		document.addEventListener('keydown', keepFocusInMenu);

		return () => {
			document.removeEventListener('keydown', keepFocusInMenu);
			previouslyFocused?.focus();
		};
	}, [isMenuOpen]);

	return (
		<header
			ref={headerRef}
			className={classNames('navigation', isMenuOpen && 'is-open', isMenuClosing && 'is-closing')}
			data-colorset="secondary"
		>
			<div className="navigation-bar">
				<Interactive
					url="/"
					className="navigation-brand"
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
						className="navigation-logo"
					/>
					{/* The link already has the name as its label, so a screen reader skips the visible name. */}
					<span
						className="navigation-wordmark"
						aria-hidden="true"
					>
						{brand.title}
					</span>
				</Interactive>

				{items.length > 0 && (
					<nav
						ref={pillRef}
						className="navigation-pill"
						aria-label="Hoofdmenu"
					>
						<ul>
							{items.map((item, index) => {
								const { menu } = item;
								const isActive = item.isActive === true;
								const isDropdownOpen = openDropdown === item.value;
								// A menu in the right half of the bar lines up with its right edge, so it stays on screen.
								const isEndDropdown = index >= items.length / 2;

								return (
									<li
										key={item.value}
										className="navigation-item"
										onPointerEnter={menu ? (event) => openOnHover(event, item.value) : undefined}
										onPointerLeave={menu ? (event) => closeAfterHover(event, item.value) : undefined}
										onPointerDown={menu ? rememberPointerType : undefined}
									>
										{!menu && (
											<Interactive
												url={item.url}
												className={classNames('navigation-link', isActive && 'is-active')}
												ariaCurrent={isActive ? 'page' : undefined}
											>
												{item.value}
											</Interactive>
										)}

										{menu && (
											<Interactive
												className={classNames('navigation-link', isActive && 'is-active', isDropdownOpen && 'is-open')}
												ariaExpanded={isDropdownOpen}
												onClick={(event) => toggleDropdown(event, item.value)}
											>
												{item.value}
												<Icon name="chevron-down" />
											</Interactive>
										)}

										{menu && isDropdownOpen && (
											<div
												className={classNames('navigation-dropdown', isEndDropdown && 'is-end')}
												data-colorset="white"
											>
												<ul className="navigation-dropdown-links">
													{menu.items.map((link) => (
														<li key={link.url}>
															<Interactive
																url={link.url}
																className={classNames('navigation-dropdown-link', link.isActive && 'is-active')}
																ariaCurrent={link.isActive ? 'page' : undefined}
															>
																<span className="navigation-dropdown-title">{link.value}</span>
																<span className="body is-small navigation-dropdown-description">{link.text}</span>
															</Interactive>
														</li>
													))}
												</ul>
												{menu.featured && (
													<NavigationFeatured featured={menu.featured} />
												)}
											</div>
										)}
									</li>
								);
							})}
						</ul>
					</nav>
				)}

				<div className="navigation-end">
					{/* The buttons have one size everywhere. "Inloggen" shows from the desktop width and "Steun DAC" from the
					    tablet width; below those they sit at the foot of the menu. */}
					{login && (
						<Link
							url={login.url}
							value={login.value}
							className="navigation-login"
						/>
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
							className="navigation-cta"
						/>
					)}
					{items.length > 0 && (
						<Button
							variant="secondary"
							icon={isMenuOpen ? 'close' : 'menu'}
							ariaLabel={isMenuOpen ? 'Sluiten' : 'Menu'}
							ariaExpanded={isMenuOpen}
							aria-controls="navigation-menu"
							onClick={handleToggleMenu}
							className="navigation-toggle"
						/>
					)}
				</div>
			</div>

			{(isMenuOpen || isMenuClosing) && (
				<div
					id="navigation-menu"
					className={classNames('navigation-menu', isMenuClosing && 'is-closing')}
					onAnimationEnd={handleMenuAnimationEnd}
				>
					<div
						className="navigation-panel"
						data-colorset="white"
					>
						<nav
							className="navigation-list"
							aria-label="Menu"
							onScroll={(event) => measureList(event.currentTarget)}
							onTransitionEnd={(event) => measureList(event.currentTarget)}
						>
							<ul>
								{items.map((item, index) => {
									const { menu } = item;
									const isRowOpen = openRow === item.value;
									const groupId = `navigation-group-${index}`;

									return (
										<li
											key={item.value}
											className={classNames('navigation-row', isRowOpen && 'is-open')}
										>
											{!menu && (
												<Interactive
													url={item.url}
													onClick={handleCloseMenu}
													className={classNames('navigation-row-link', item.isActive && 'is-active')}
													ariaCurrent={item.isActive ? 'page' : undefined}
												>
													<span className="navigation-row-label">{item.value}</span>
													{item.text && <span className="body is-small navigation-row-description">{item.text}</span>}
												</Interactive>
											)}

											{/* On a phone the group's pages open under it; on a tablet they show in the second column. */}
											{menu && (
												<Interactive
													onClick={() => toggleRow(item.value)}
													className="navigation-row-link"
													ariaExpanded={isRowOpen}
													aria-controls={isPhone ? groupId : 'navigation-group'}
												>
													<span className="navigation-row-label">{item.value}</span>
													{item.text && <span className="body is-small navigation-row-description">{item.text}</span>}
													<Icon name="chevron-down" />
												</Interactive>
											)}

											{/* A group's pages are always here, so they can slide open and closed. A closed group is inert: its
											    links cannot be reached with Tab or by a screen reader. */}
											{menu && (
												<div
													id={groupId}
													className="navigation-row-menu"
													inert={!isRowOpen}
												>
													<ul>
														{menu.items.map((link) => (
															<li key={link.url}>
																<Interactive
																	url={link.url}
																	onClick={handleCloseMenu}
																	className={classNames('navigation-row-link', link.isActive && 'is-active')}
																	ariaCurrent={link.isActive ? 'page' : undefined}
																>
																	<span className="navigation-row-label">{link.value}</span>
																	<span className="body is-small navigation-row-description">{link.text}</span>
																</Interactive>
															</li>
														))}
													</ul>
												</div>
											)}
										</li>
									);
								})}
							</ul>
						</nav>

						{/* The second column on a tablet: the pages of the chosen group and its featured block. The key makes React
						    draw it anew for another group, so it rises in again. */}
						{shownGroup?.menu && (
							<div
								key={shownGroup.value}
								id="navigation-group"
								className="navigation-group"
							>
								<p className="body is-caption navigation-group-caption">{shownGroup.value}</p>
								<ul>
									{shownGroup.menu.items.map((link) => (
										<li key={link.url}>
											<Interactive
												url={link.url}
												onClick={handleCloseMenu}
												className={classNames('navigation-row-link', link.isActive && 'is-active')}
												ariaCurrent={link.isActive ? 'page' : undefined}
											>
												<span className="navigation-row-label">{link.value}</span>
												<span className="body is-small navigation-row-description">{link.text}</span>
											</Interactive>
										</li>
									))}
								</ul>
								{shownGroup.menu.featured && (
									<NavigationFeatured featured={shownGroup.menu.featured} />
								)}
							</div>
						)}

						<div className={classNames('navigation-foot', isListCut && 'is-raised')}>
							{support && (
								<Button
									url={support.url}
									variant="outline"
									value={support.value}
									onClick={handleCloseMenu}
									className="navigation-foot-support"
								/>
							)}
							{login && (
								<Button
									url={login.url}
									variant="secondary"
									value={login.value}
									onClick={handleCloseMenu}
								/>
							)}
						</div>
					</div>
				</div>
			)}
		</header>
	);
};

export default Navigation;
