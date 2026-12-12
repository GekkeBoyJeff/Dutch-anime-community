'use client';

// Menu is a short list that opens from one element, the round ⋯ button or the one put in it: actions, links or a
// choice, as rows or as tiles. An action that removes something comes last, in red ("Verwijderen"); a choice ticks the
// picked item (the access of a role in "Beheer"); tiles are a panel at the bottom of a phone, or with colours a choice
// of colours.

// 'use client' makes this component also run in the browser: Base UI keeps whether the menu is open in React state.

import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { BaseUIEvent } from '@base-ui/react/types';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { MouseEventHandler, ReactElement, RefObject, TouchEvent as ReactTouchEvent } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// One line in the menu.
export type MenuItem = {
	// The visible text ("Aanpassen"). In a choice it is also the value that is picked.
	label: string;
	// An icon before the text, or above it as a tile.
	icon?: IconName;
	// A colour (#rrggbb), shown as a round swatch in place of the icon and the text, for a choice of colours in a menu
	// with layout 'tiles'; the text is then only read out by screen readers. Leave it out for anything else.
	color?: string;
	// How many things wait behind the item, beside its name ("Concepten 1"). Leave it out when nothing waits.
	count?: number;
	// Shows the item in red, for the last item when it removes something ("Verwijderen").
	isDanger?: boolean;
	// Shows the item greyed out and not clickable, such as "Omlaag" on the last row. Defaults to false.
	disabled?: boolean;
	// Marks the item you are on, for a link: the page itself ('page'), or the module the page is in ('location').
	// Defaults to none.
	ariaCurrent?: 'page' | 'location';
	// The key that does the same, shown in grey on the right ("⌘D"). Leave it out when there is none.
	shortcut?: string;
	// Where the item goes: it is then a link, so a middle click opens it in a new tab and hovering shows its address.
	// Defaults to none: an action with onClick.
	url?: string;
	// Called when the item is chosen.
	onClick?: MouseEventHandler<HTMLElement>;
};

// How the items are laid out: one under the other ('list'), or as tiles with the icon above the name, several in a row
// ('tiles').
export type MenuLayout = 'list' | 'tiles';

export type MenuProps = {
	// The items, top to bottom.
	items: MenuItem[];
	// Makes the menu a choice: the label of the picked item, which gets a tick ("Lezen").
	value?: string;
	// How the items are laid out (see MenuLayout). Defaults to 'list'.
	layout?: MenuLayout;
	// The one element that opens the menu, such as a cell of a table: Base UI gives it the menu's behaviour. Defaults
	// to the round ⋯ button.
	children?: ReactElement;
	// Opens the menu when its element is held a little longer than a tap, or right-clicked, instead of on a click, for an
	// element whose click does something else, such as a tab that leads to its module. With the finger still down, it
	// slides onto an item and lets go to choose it. It still opens above or below that element, or its anchor. Defaults
	// to false.
	isContextMenu?: boolean;
	// The element the list opens against instead of the menu's own element, such as the whole row of tabs a tab is in,
	// so the list of every tab opens in the same place. Leave it out to open against the menu's own element.
	anchor?: RefObject<HTMLElement | null>;
	// The screen-reader name of the round ⋯ button. Defaults to 'Meer acties'.
	triggerLabel?: string;
	// Whether it is open, when the parent keeps track of that. Leave it out to let the menu track it.
	open?: boolean;
	// Called with the label of the item picked in a choice.
	onValueChange?: (value: string) => void;
	// Called with the new state every time it opens or closes.
	onOpenChange?: (open: boolean) => void;
	// Opens the list with its top-left corner on the trigger, without a gap, like the menu of a right-click: for a menu
	// at the pointer, whose trigger is an empty point there. It turns left or upwards only where there is no room.
	// Defaults to false.
	isAtPointer?: boolean;
};

// The gap between the trigger and the list, in pixels (Base UI places the list in pixels): spacing(s).
const SIDE_OFFSET = 8;

// Without room below its element, a menu that opens on a long press would by Base UI's default slide up over that
// element, under the finger, so lifting the finger without moving would choose the tile there. Flipping to above the
// element, as a menu that opens on a click does, keeps the tiles clear of the finger.
const LONG_PRESS_COLLISION_AVOIDANCE = {
	side: 'flip',
	fallbackAxisSide: 'none',
} as const;

// How long a finger rests on the element of a menu that opens on a long press before it opens, in milliseconds: a
// little longer than a tap. Base UI's own long press waits 500 ms and cannot be set, so the menu times the hold itself.
const LONG_PRESS_MS = 300;

// How far the finger may move while it rests, in pixels, as in Base UI's own long press: further, and the press is a
// scroll of the page instead.
const LONG_PRESS_SLOP = 10;

// A finger resting on the element of a menu that opens on a long press: where it went down, and whether its hold has
// opened the menu, so that it now slides over the items.
type MenuPress = {
	x: number;
	y: number;
	hasOpened: boolean;
};

type MenuItemContentProps = {
	// The line to show.
	item: MenuItem;
};

type MenuChoiceProps = {
	// The items to choose from, top to bottom.
	items: MenuItem[];
	// The label of the picked item, which gets a tick.
	value: string;
	// Called with the label of the item picked.
	onValueChange?: (value: string) => void;
	// The place in the list of the item a finger slides over after a long press, which is highlighted. Leave it out
	// when no finger slides over the list.
	touchedIndex?: number;
};

type MenuActionsProps = {
	// The actions and links, top to bottom.
	items: MenuItem[];
	// The place in the list of the item a finger slides over after a long press, which is highlighted. Leave it out
	// when no finger slides over the list.
	touchedIndex?: number;
};

type MenuListProps = {
	// The items, top to bottom.
	items: MenuItem[];
	// The label of the picked item, for a choice. Leave it out for a menu of actions or pages.
	value?: string;
	// Called with the label of the item picked in a choice.
	onValueChange?: (value: string) => void;
	// How the items are laid out.
	layout: MenuLayout;
	// Where the list opens along its trigger.
	align: 'start' | 'center' | 'end';
	// Whether the list opens at the pointer, against it.
	isAtPointer: boolean;
	// Whether the menu opens on a long press, which keeps the list clear of the finger.
	isContextMenu: boolean;
	// The element the list opens against. A menu that opens on a long press always gets one, as Base UI would otherwise
	// open it at the finger. Leave it out to open against the trigger.
	anchor?: RefObject<HTMLElement | null>;
	// The place in the list of the item a finger slides over after a long press, which is highlighted. Leave it out
	// when no finger slides over the list.
	touchedIndex?: number;
};

type LongPressMenuProps = {
	// The items, top to bottom.
	items: MenuItem[];
	// The label of the picked item, for a choice. Leave it out for a menu of actions or pages.
	value?: string;
	// Called with the label of the item picked in a choice.
	onValueChange?: (value: string) => void;
	// How the items are laid out.
	layout: MenuLayout;
	// Where the list opens along its element.
	align: 'start' | 'center' | 'end';
	// Whether the list opens at the pointer, against it.
	isAtPointer: boolean;
	// The element the list opens against. Leave it out to open against the menu's own element.
	anchor?: RefObject<HTMLElement | null>;
	// The one element that is held or right-clicked to open the menu.
	children?: ReactElement;
	// Whether it is open, when the parent keeps track of that. Leave it out to let the menu track it.
	open?: boolean;
	// Called with the new state every time it opens or closes.
	onOpenChange?: (open: boolean) => void;
};

// The item under a point of the screen that can be chosen, or null. A finger stays with the element it went down on,
// so that element's touch events cannot tell which item the finger is over: the point can.
const findItemAt = (x: number, y: number): HTMLElement | null => (
	document.elementFromPoint(x, y)?.closest<HTMLElement>('.menu-item:not([data-disabled])') ?? null
);

// Whether a finger has moved further from where it went down than a resting finger may.
const hasMovedAway = (press: MenuPress, touch: Touch): boolean => (
	Math.abs(touch.clientX - press.x) > LONG_PRESS_SLOP || Math.abs(touch.clientY - press.y) > LONG_PRESS_SLOP
);

// The place of an item among the items of its menu, which are in the order they are given.
const getItemIndex = (item: HTMLElement): number => {
	const items = item.closest('.menu')?.querySelectorAll('.menu-item') ?? [];

	return Array.from(items).indexOf(item);
};

// What a line of the menu shows, the same for an action, a link and a choice: its icon, its text, how many things wait
// and its key; or for a colour only its swatch.
const MenuItemContent = ({ item }: MenuItemContentProps) => {
	if (item.color) {
		return (
			<>
				<span
					className="menu-item-swatch"
					style={{ backgroundColor: item.color }}
				/>
				<VisuallyHidden value={item.label} />
			</>
		);
	}

	return (
		<>
			{item.icon && (
				<Icon name={item.icon} />
			)}
			{item.label}
			{typeof item.count === 'number' && (
				<Tag
					value={String(item.count)}
					tone="count"
				/>
			)}
			{item.shortcut && (
				<kbd
					className="menu-item-shortcut"
					aria-hidden="true"
				>
					{item.shortcut}
				</kbd>
			)}
		</>
	);
};

// The items of a choice: picking one ticks it and closes the menu.
const MenuChoice = ({
	items,
	value,
	onValueChange,
	touchedIndex,
}: MenuChoiceProps) => (
	<BaseMenu.RadioGroup
		className="menu-choice"
		value={value}
		onValueChange={(next) => onValueChange?.(next as string)}
	>
		{items.map((item, index) => (
			<BaseMenu.RadioItem
				key={item.label}
				value={item.label}
				label={item.label}
				// A choice is done once picked, so it closes; Base UI's default keeps a radio item's menu open.
				closeOnClick
				className={classNames('menu-item', item.color && 'has-swatch', index === touchedIndex && 'is-touched')}
			>
				<MenuItemContent item={item} />
				<BaseMenu.RadioItemIndicator className="menu-item-tick">
					<Icon name="check" />
				</BaseMenu.RadioItemIndicator>
			</BaseMenu.RadioItem>
		))}
	</BaseMenu.RadioGroup>
);

// The items of a menu of actions and links: a link goes to its page, an action calls its onClick.
const MenuActions = ({
	items,
	touchedIndex,
}: MenuActionsProps) => (
	<>
		{items.map((item, index) => {
			const className = classNames(
				'menu-item',
				item.isDanger && 'is-danger',
				item.color && 'has-swatch',
				index === touchedIndex && 'is-touched',
			);

			if (item.url) {
				// A link item leaves its menu open after a click (Base UI's default); a menu that stays on screen while
				// the next page loads would then stay open over it.
				return (
					<BaseMenu.LinkItem
						key={item.label}
						label={item.label}
						closeOnClick
						className={className}
						render={(
							<Interactive
								url={item.url}
								ariaCurrent={item.ariaCurrent}
							/>
						)}
					>
						<MenuItemContent item={item} />
					</BaseMenu.LinkItem>
				);
			}

			return (
				<BaseMenu.Item
					key={item.label}
					label={item.label}
					disabled={item.disabled}
					className={className}
					onClick={item.onClick}
				>
					<MenuItemContent item={item} />
				</BaseMenu.Item>
			);
		})}
	</>
);

// The list that opens, the same for a menu that opens on a click and one that opens on a long press: its items as
// actions, links or a choice.
const MenuList = ({
	items,
	value,
	onValueChange,
	layout,
	align,
	isAtPointer,
	isContextMenu,
	anchor,
	touchedIndex,
}: MenuListProps) => (
	<BaseMenu.Portal>
		<BaseMenu.Positioner
			className="menu-positioner"
			anchor={anchor}
			collisionAvoidance={isContextMenu ? LONG_PRESS_COLLISION_AVOIDANCE : undefined}
			align={align}
			sideOffset={isAtPointer ? 0 : SIDE_OFFSET}
			alignOffset={0}
			arrowPadding={isAtPointer ? 0 : undefined}
		>
			<BaseMenu.Popup
				className={classNames('menu', layout === 'tiles' && 'is-tiles')}
				data-colorset="white"
			>
				{value !== undefined ? (
					<MenuChoice
						items={items}
						value={value}
						onValueChange={onValueChange}
						touchedIndex={touchedIndex}
					/>
				) : (
					<MenuActions
						items={items}
						touchedIndex={touchedIndex}
					/>
				)}
			</BaseMenu.Popup>
		</BaseMenu.Positioner>
	</BaseMenu.Portal>
);

// Follows a finger held on the element of a menu, as Base UI's own long press waits 500 ms and lets the page scroll:
// after LONG_PRESS_MS it calls onHold, then highlights the item the finger slides over and chooses the one it lets go on.
const useLongPressChoice = (onHold: () => void) => {
	// The element of the menu, whose touch events follow the finger.
	const triggerRef = useRef<HTMLDivElement>(null);
	const pressRef = useRef<MenuPress | null>(null);
	const holdTimerRef = useRef<number>(undefined);
	const [touchedIndex, setTouchedIndex] = useState<number>();

	// Forgets the finger: it lifted, left the screen, moved away before the hold was long enough, or a second one came.
	const endPress = () => {
		window.clearTimeout(holdTimerRef.current);
		pressRef.current = null;
		setTouchedIndex(undefined);
	};

	const handleTouchStart = (event: BaseUIEvent<ReactTouchEvent<HTMLElement>>) => {
		const touch = event.touches[0];

		// Base UI starts a hold of its own, of 500 ms; this menu times the hold itself.
		event.preventBaseUIHandler();
		endPress();

		if (!touch || event.touches.length > 1) {
			return;
		}

		const press: MenuPress = {
			x: touch.clientX,
			y: touch.clientY,
			hasOpened: false,
		};

		pressRef.current = press;
		holdTimerRef.current = window.setTimeout(() => {
			press.hasOpened = true;
			onHold();
		}, LONG_PRESS_MS);
	};

	const handleTouchEnd = (event: ReactTouchEvent<HTMLElement>) => {
		const press = pressRef.current;
		const touch = event.changedTouches[0];

		endPress();

		if (!press?.hasOpened || !touch) {
			return;
		}

		// The finger lifting after its hold opened the menu would also count as a click on the element, and a tab would
		// then lead away from the panel that just opened. Cancelling the touchend stops that click.
		event.preventDefault();
		findItemAt(touch.clientX, touch.clientY)?.click();
	};

	const handleTouchCancel = () => {
		endPress();
	};

	const handleTouchMove = useEffectEvent((event: TouchEvent) => {
		const press = pressRef.current;
		const touch = event.touches[0];

		if (!press || !touch) {
			return;
		}

		if (!press.hasOpened) {
			if (hasMovedAway(press, touch)) {
				endPress();
			}

			return;
		}

		// The finger slides over the items now, so the page must not scroll under it.
		event.preventDefault();
		const item = findItemAt(touch.clientX, touch.clientY);
		setTouchedIndex(item ? getItemIndex(item) : undefined);
	});

	useEffect(() => {
		const trigger = triggerRef.current;
		const listener = (event: TouchEvent) => handleTouchMove(event);

		// React listens to touchmove as passive, and a passive listener cannot stop the page from scrolling.
		trigger?.addEventListener('touchmove', listener, { passive: false });

		return () => {
			trigger?.removeEventListener('touchmove', listener);
			window.clearTimeout(holdTimerRef.current);
		};
	}, []);

	return {
		triggerRef,
		touchedIndex,
		handleTouchStart,
		handleTouchEnd,
		handleTouchCancel,
	};
};

// The menu that opens when its element is held a little longer than a tap, or right-clicked. With the finger still
// down, the item under it is highlighted as it slides, and letting go on an item chooses it; letting go anywhere else
// leaves the menu open. Base UI opens it on a right click; useLongPressChoice follows the hold, the slide and the
// letting go.
const LongPressMenu = ({
	items,
	value,
	onValueChange,
	layout,
	align,
	isAtPointer,
	anchor,
	children,
	open,
	onOpenChange,
}: LongPressMenuProps) => {
	// Whether the menu is open, kept here when the parent does not keep track of it, so the hold can open it.
	const [isOpen, setIsOpen] = useState(false);

	const handleOpenChange = (isNowOpen: boolean) => {
		setIsOpen(isNowOpen);
		onOpenChange?.(isNowOpen);
	};

	const {
		triggerRef,
		touchedIndex,
		handleTouchStart,
		handleTouchEnd,
		handleTouchCancel,
	} = useLongPressChoice(() => handleOpenChange(true));

	return (
		<BaseContextMenu.Root
			open={open ?? isOpen}
			onOpenChange={handleOpenChange}
		>
			<BaseContextMenu.Trigger
				ref={triggerRef}
				render={children}
				onTouchStart={handleTouchStart}
				onTouchEnd={handleTouchEnd}
				onTouchCancel={handleTouchCancel}
			/>
			<MenuList
				items={items}
				value={value}
				onValueChange={onValueChange}
				layout={layout}
				align={align}
				isAtPointer={isAtPointer}
				isContextMenu
				anchor={anchor ?? triggerRef}
				touchedIndex={touchedIndex}
			/>
		</BaseContextMenu.Root>
	);
};

// Base UI's Menu handles arrow-key focus, typing a letter to jump to an item, and keeping the list on the screen: a
// list that has no room below its trigger, such as one opened from the bottom of a phone, opens above it.
const Menu = ({
	items,
	value,
	layout = 'list',
	children,
	isContextMenu = false,
	triggerLabel = 'Meer acties',
	open,
	onValueChange,
	onOpenChange,
	isAtPointer = false,
	anchor,
}: MenuProps) => {
	// A ⋯ menu sits at the right end of a row, so it opens to the left; a choice and tiles open centred on their
	// element; a menu at the pointer opens to the right of it.
	let align: 'start' | 'center' | 'end' = 'end';

	if (value !== undefined || layout === 'tiles') {
		align = 'center';
	}

	if (isAtPointer) {
		align = 'start';
	}

	if (isContextMenu) {
		return (
			<LongPressMenu
				items={items}
				value={value}
				onValueChange={onValueChange}
				layout={layout}
				align={align}
				isAtPointer={isAtPointer}
				anchor={anchor}
				open={open}
				onOpenChange={onOpenChange}
			>
				{children}
			</LongPressMenu>
		);
	}

	return (
		<BaseMenu.Root
			open={open}
			onOpenChange={onOpenChange}
		>
			<BaseMenu.Trigger
				render={children ?? (
					<Button
						variant="secondary"
						size="small"
						icon="dots"
						ariaLabel={triggerLabel}
					/>
				)}
			/>
			<MenuList
				items={items}
				value={value}
				onValueChange={onValueChange}
				layout={layout}
				align={align}
				isAtPointer={isAtPointer}
				isContextMenu={false}
				anchor={anchor}
			/>
		</BaseMenu.Root>
	);
};

export default Menu;
