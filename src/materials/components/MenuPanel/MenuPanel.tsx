'use client';

// MenuPanel is the phone and tablet menu that takes the place of the page under a top bar: every page a row in a white
// panel, the pages of a group unfolding under its row on a phone and, in the layout with columns, in a second column on
// a tablet, and a foot with buttons that stays put while the rows scroll. It unfolds from under the bar with its rows
// rising in turn, and closing plays that backwards.

// 'use client' makes this component also run in the browser: whether it is folding away and which group is open are
// React state, and it reads the current address (usePathname) to close when the visitor goes to another page. It
// starts where the element around it ends, which is the bar it opens from, and keeps Tab inside that element.
import { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { type AnimationEvent as ReactAnimationEvent, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from 'react';

import { useOverlay } from '@/hooks/useOverlay';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import type { ButtonProps } from '@/materials/basics/Button/Button';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';
import MenuFeatured from '@/materials/components/MenuFeatured/MenuFeatured';
import type { MenuFeaturedProps } from '@/materials/components/MenuFeatured/MenuFeatured';

// A page in a group of the menu.
export type MenuPanelPage = {
	// The page name, e.g. "Regels en veiligheid".
	value: string;
	// One line under the name, e.g. "De huisregels en hoe je iets meldt". Defaults to none.
	text?: string;
	// Where the link goes.
	url: string;
	// How many things wait on the page, as a number at the end of its row. Defaults to none.
	count?: number;
	// Whether the visitor is on this page or on a page under it: the link is marked and read out as the current page.
	// Defaults to false.
	isActive?: boolean;
};

// The pages under a row of the menu, and a highlighted block beside them.
export type MenuPanelGroup = {
	// The pages, in order.
	items: MenuPanelPage[];
	// The highlighted block beside the pages, in the second column on a tablet (the layout 'columns'). Defaults to none.
	featured?: MenuFeaturedProps;
};

// A row of the menu: a page, or a group of pages under its name.
export type MenuPanelItem = {
	// The page name, e.g. "Agenda".
	value: string;
	// One line under the name, e.g. "Meetups, online avonden en de cons". Defaults to none.
	text?: string;
	// Where the page is. A row with a group is a page too: its name goes there.
	url: string;
	// The pages under this one: in place under its row, or in the second column on a tablet (the layout 'columns').
	// Defaults to none: the row is a plain link.
	menu?: MenuPanelGroup;
	// Whether this row is the current one. A plain row is then marked and read out as the current page; a group's row
	// only while you are on the group's own address. Defaults to false.
	isActive?: boolean;
	// Whether something new waits under this row: a red dot at its end, read out as "nieuws". Defaults to false.
	hasNews?: boolean;
};

export type MenuPanelProps = {
	// The id of the menu, for the aria-controls of the button that opens it.
	id: string;
	// Whether the menu is open. The parent keeps track of it; when it turns false, the menu folds away and then goes.
	open: boolean;
	// Called when the menu should close: on Escape, on a link to the page you are on, and when another page comes in.
	onClose: () => void;
	// The rows, in order.
	items: MenuPanelItem[];
	// The buttons at the foot, e.g. "Inloggen". Defaults to none.
	actions?: ButtonProps[];
	// Where a group's pages show on a tablet: in a second column beside the rows ('columns'), or unfolding under their
	// row, as on a phone ('list'). Defaults to 'columns'.
	layout?: 'columns' | 'list';
};

type MenuPanelLabelProps = {
	// The page name, e.g. "Regels en veiligheid".
	value: string;
};

type MenuPanelPagesProps = {
	// The pages of a group, in order.
	items: MenuPanelPage[];
	// Runs when a page is picked, with its address.
	onLinkClick: (url: string) => void;
};

type MenuPanelRowProps = {
	// The page the row is for; a page with a menu is a group with its pages under it.
	item: MenuPanelItem;
	// Its place in the list, which lets the rows rise in one after the other.
	index: number;
	// The id of its pages under it, which its first chevron unfolds.
	pagesId: string;
	// The id of the second column on a tablet, which its other chevron fills.
	groupId: string;
	// Whether its pages are unfolded under it (one column).
	isOpen: boolean;
	// Whether its pages fill the second column (the layout 'columns' on a tablet).
	isSelected: boolean;
	// Unfolds or folds its pages.
	onToggle: () => void;
	// Puts its pages in the second column.
	onSelect: () => void;
	// Runs when a link in the row is picked, with its address.
	onLinkClick: (url: string) => void;
	// A mouse that rests on a group's row selects it for the second column; leaving the row stops that.
	onPointerEnter: (event: ReactPointerEvent<HTMLElement>) => void;
	onPointerLeave: () => void;
};

type MenuPanelContentProps = {
	// The rows, in order: a row with a group has its pages under it.
	items: MenuPanelItem[];
	// The buttons at the foot.
	actions: ButtonProps[];
	// Runs when a link in the menu is picked, with its address.
	onLinkClick: (url: string) => void;
};

// A mouse that rests on a group's row selects it for the second column after a moment, so moving past it on the way
// elsewhere changes nothing.
const HOVER_SELECT_DELAY_MS = 80;

// Whether a link leads to the page at `pathname`; the addresses end in a slash or not, depending on who wrote them.
export const isCurrentPage = (url: string, pathname: string) => url.replace(/\/+$/, '') === pathname.replace(/\/+$/, '');

// The place of a row in its list, which the stylesheet reads to let the rows rise in one after the other.
const getStaggerStyle = (index: number) => ({ '--menu-panel-index': index }) as CSSProperties;

// The name of a page in the menu, with the dot in front of it. While its link waits for the page to come in, the dot
// pulses (is-pending); a page that was loaded beforehand opens at once and never shows it. useLinkStatus only works
// inside the link, which is why this is a component of its own.
const MenuPanelLabel = ({ value }: MenuPanelLabelProps) => {
	const { pending } = useLinkStatus();

	return <span className={classNames('menu-panel-label', pending && 'is-pending')}>{value}</span>;
};

// The pages of a group: under its row, or in the second column (the layout 'columns' on a tablet).
const MenuPanelPages = ({ items, onLinkClick }: MenuPanelPagesProps) => {
	return (
		<ul className="menu-panel-pages">
			{items.map((page) => (
				<li
					key={page.url}
					className="menu-panel-page"
				>
					<Interactive
						url={page.url}
						onClick={() => onLinkClick(page.url)}
						ariaCurrent={page.isActive ? 'page' : undefined}
						className="menu-panel-row-link"
					>
						<MenuPanelLabel value={page.value} />
						{typeof page.count === 'number' && (
							<Tag
								value={String(page.count)}
								tone="count"
							/>
						)}
						{page.text && <span className="body is-small menu-panel-row-description">{page.text}</span>}
					</Interactive>
				</li>
			))}
		</ul>
	);
};

// One row of the panel: the page's name, and for a group a chevron that unfolds its pages under the row (one column)
// and one that puts them in the second column (the layout 'columns' on a tablet), with the pages themselves.
const MenuPanelRow = ({
	item,
	index,
	pagesId,
	groupId,
	isOpen,
	isSelected,
	onToggle,
	onSelect,
	onLinkClick,
	onPointerEnter,
	onPointerLeave,
}: MenuPanelRowProps) => {
	const pathname = usePathname();
	const { menu } = item;
	// A plain row is marked while it is current. A group's row is marked only while the group is current and you are on
	// the group's own address, because on one of its pages that page is marked in the group instead. A group that opens
	// at the address of its first page is passed as not current, so that page alone carries the mark and the panel never
	// shows two.
	const isActive = item.isActive === true && (!menu || isCurrentPage(item.url, pathname));

	return (
		<li
			className={classNames('menu-panel-row', isOpen && 'is-open')}
			style={getStaggerStyle(index)}
		>
			<div
				className="menu-panel-row-head"
				onPointerEnter={menu ? onPointerEnter : undefined}
				onPointerLeave={menu ? onPointerLeave : undefined}
			>
				<Interactive
					url={item.url}
					onClick={() => onLinkClick(item.url)}
					className="menu-panel-row-link"
					ariaCurrent={isActive ? 'page' : undefined}
				>
					<MenuPanelLabel value={item.value} />
					{item.hasNews && (
						<span className="menu-panel-news">
							<VisuallyHidden value="nieuws" />
						</span>
					)}
					{item.text && <span className="body is-small menu-panel-row-description">{item.text}</span>}
				</Interactive>
				{menu && (
					<>
						<Interactive
							onClick={onToggle}
							className="menu-panel-row-toggle"
							icon="chevron-down"
							value={`Pagina's onder ${item.value}`}
							ariaExpanded={isOpen}
							aria-controls={pagesId}
						/>
						<Interactive
							onClick={onSelect}
							className="menu-panel-row-select"
							icon="chevron-right"
							value={`Pagina's onder ${item.value}`}
							ariaPressed={isSelected}
							aria-controls={groupId}
						/>
					</>
				)}
			</div>

			{menu && (
				<div
					id={pagesId}
					className="menu-panel-row-menu"
					inert={!isOpen}
				>
					<MenuPanelPages
						items={menu.items}
						onLinkClick={onLinkClick}
					/>
				</div>
			)}
		</li>
	);
};

// The white panel: the rows, a group's pages under its row or in a second column (the layout 'columns' on a tablet),
// and the foot with the buttons.
const MenuPanelContent = ({ items, actions, onLinkClick }: MenuPanelContentProps) => {
	const baseId = useId();
	// The panel is drawn anew each time the menu opens, so these are where it starts: with the group of the page you are
	// on already open, so you see where you are. The second column (the layout 'columns' on a tablet) always shows a
	// group: without one of your own, the first.
	const currentGroup = items.find((item) => item.menu?.items.some((page) => page.isActive));
	const firstGroup = items.find((item) => item.menu);
	// A group opens in place (openRow) and fills the second column (selectedGroup). Both are kept, and the stylesheet
	// shows the one that belongs to the layout and the screen width.
	const [openRow, setOpenRow] = useState(currentGroup?.value ?? null);
	const [selectedGroup, setSelectedGroup] = useState((currentGroup ?? firstGroup)?.value ?? null);
	const [isListCut, setIsListCut] = useState(false);
	const listRef = useRef<HTMLElement | null>(null);
	const hoverTimerRef = useRef<number | undefined>(undefined);
	const groupId = `${baseId}-group`;

	const selectedItem = items.find((item) => item.value === selectedGroup && item.menu);

	const handleToggleRow = (label: string) => setOpenRow(openRow === label ? null : label);

	// With a mouse, resting on a group's row selects it for the second column. Without a second column this shows
	// nothing.
	const handleGroupPointerEnter = (event: ReactPointerEvent<HTMLElement>, label: string) => {
		if (event.pointerType !== 'mouse') {
			return;
		}

		window.clearTimeout(hoverTimerRef.current);
		hoverTimerRef.current = window.setTimeout(() => setSelectedGroup(label), HOVER_SELECT_DELAY_MS);
	};

	const handleGroupPointerLeave = () => window.clearTimeout(hoverTimerRef.current);

	// A button at the foot does its own job (a link leads to its page, a sign-out button signs out); a link to the page
	// you are on also closes the menu, like every link in it.
	const handleActionClick = (event: ReactMouseEvent<HTMLElement>, action: ButtonProps) => {
		action.onClick?.(event);

		if (action.url) {
			onLinkClick(action.url);
		}
	};

	// In one column the foot of the menu stays put and the list scrolls above it; while the list runs on under the foot,
	// the foot gets a soft edge. It is measured when the list scrolls and whenever its height changes.
	const measureList = (list: HTMLElement) => {
		setIsListCut(list.scrollTop + list.clientHeight < list.scrollHeight - 1);
	};

	// While a group unfolds, and the one before it folds away, the list scrolls along, so all its pages are in view. The
	// browser reports a new height before it paints, so nothing blinks.
	useLayoutEffect(() => {
		const list = listRef.current;
		const rows = list?.firstElementChild;

		if (!list || !rows) {
			return undefined;
		}

		const observer = new ResizeObserver(() => {
			list.querySelector('.menu-panel-row.is-open')?.scrollIntoView({ block: 'nearest' });
			measureList(list);
		});

		observer.observe(rows);

		return () => observer.disconnect();
	}, []);

	return (
		<div
			className="menu-panel-content"
			data-colorset="white"
		>
			<nav
				ref={listRef}
				className="menu-panel-list"
				aria-label="Menu"
				onScroll={(event) => measureList(event.currentTarget)}
			>
				<ul>
					{items.map((item, index) => (
						<MenuPanelRow
							key={item.value}
							item={item}
							index={index}
							pagesId={`${baseId}-row-${index}`}
							groupId={groupId}
							isOpen={openRow === item.value}
							isSelected={selectedGroup === item.value}
							onToggle={() => handleToggleRow(item.value)}
							onSelect={() => setSelectedGroup(item.value)}
							onLinkClick={onLinkClick}
							onPointerEnter={(event) => handleGroupPointerEnter(event, item.value)}
							onPointerLeave={handleGroupPointerLeave}
						/>
					))}
				</ul>
			</nav>

			{selectedItem?.menu && (
				<div
					key={selectedItem.value}
					id={groupId}
					className="menu-panel-group"
				>
					<p className="body is-caption menu-panel-group-caption">{selectedItem.value}</p>
					<MenuPanelPages
						items={selectedItem.menu.items}
						onLinkClick={onLinkClick}
					/>
					{selectedItem.menu.featured && (
						<MenuFeatured {...selectedItem.menu.featured} />
					)}
				</div>
			)}

			<div className={classNames('menu-panel-foot', isListCut && 'is-raised')}>
				{actions.map((action, index) => (
					<Button
						// The buttons have no id of their own and never change order.
						key={index}
						{...action}
						onClick={(event) => handleActionClick(event, action)}
					/>
				))}
			</div>
		</div>
	);
};

// While the menu is open, Tab stays in the element around it (the bar it opens from, and the menu), starting at the
// first link of the menu. Closing it returns focus to where it was.
const useMenuFocusTrap = (panelRef: RefObject<HTMLElement | null>, isOpen: boolean) => {
	useEffect(() => {
		const panel = panelRef.current;
		const container = panel?.parentElement;

		if (!isOpen || !panel || !container) {
			return;
		}

		const previouslyFocused = document.activeElement as HTMLElement | null;
		// The links of a closed group are still in the page (so the group can slide open), but inert: they are skipped.
		const findVisibleFocusables = () => Array.from(container.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
			.filter((element) => element.getClientRects().length > 0 && !element.closest('[inert]'));

		panel.querySelector<HTMLElement>('.menu-panel-list a, .menu-panel-list button')?.focus();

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
			const isOutsideMenu = !container.contains(focused);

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
	}, [panelRef, isOpen]);
};

const MenuPanel = ({
	id,
	open,
	onClose,
	items,
	actions = [],
	layout = 'columns',
}: MenuPanelProps) => {
	const pathname = usePathname();
	const [isShown, setIsShown] = useState(open);
	const panelRef = useRef<HTMLDivElement | null>(null);
	const previousPathnameRef = useRef(pathname);
	const isClosing = isShown && !open;

	// Opening shows the menu at once. Setting state during the render, when `open` changed, is React's way to follow a
	// new value without an extra effect.
	if (open && !isShown) {
		setIsShown(true);
	}

	// The menu starts where the element around it ends, right under the bar it opens from. Where that is differs per
	// screen width, so it is measured each time the menu opens, before the browser paints; the stylesheet reads it as
	// --menu-panel-top.
	useLayoutEffect(() => {
		const panel = panelRef.current;
		const container = panel?.parentElement;

		if (!open || !panel || !container) {
			return;
		}

		panel.style.setProperty('--menu-panel-top', `${container.getBoundingClientRect().bottom}px`);
	}, [open]);

	// A new page has come in: the menu folds away over it, so the page and the menu change together. The parent keeps
	// `open`, so the menu asks it to close from an effect, before the browser paints: a component may not change its
	// parent's state while it renders.
	const closeOnPageChange = useEffectEvent(() => {
		if (open) {
			onClose();
		}
	});

	useLayoutEffect(() => {
		if (pathname === previousPathnameRef.current) {
			return;
		}

		previousPathnameRef.current = pathname;
		closeOnPageChange();
	}, [pathname]);

	// A link to the page you are already on loads nothing, so it closes the menu at once. Every other link leaves it
	// open until its page has come in (above).
	const handleLinkClick = (url: string) => {
		if (isCurrentPage(url, pathname)) {
			onClose();
		}
	};

	// Closing plays the opening backwards: the whole menu folds up, with its content in it, and goes when that fold ends.
	// The rows' own animations end here too, as they bubble up; only the menu's own fold may take it away. Under
	// "reduce motion" the fold lasts a moment, so the menu goes at once.
	const handleAnimationEnd = (event: ReactAnimationEvent<HTMLDivElement>) => {
		if (event.target === event.currentTarget && isClosing) {
			setIsShown(false);
		}
	};

	// While the menu is open, the page behind it cannot scroll and Escape closes it.
	useOverlay(open, onClose);
	useMenuFocusTrap(panelRef, open);

	if (!isShown) {
		return null;
	}

	return (
		<div
			ref={panelRef}
			id={id}
			className={classNames('menu-panel', layout === 'columns' && 'is-columns', isClosing && 'is-closing')}
			onAnimationEnd={handleAnimationEnd}
		>
			<MenuPanelContent
				items={items}
				actions={actions}
				onLinkClick={handleLinkClick}
			/>
		</div>
	);
};

export default MenuPanel;
