'use client';

// Menu is a short list that opens from one element, the round ⋯ button or the one put in it: actions, links or a
// choice, as rows or as tiles. An action that removes something comes last, in red ("Verwijderen"); a choice ticks the
// picked item (the access of a role in "Beheer"); tiles are a panel at the bottom of a phone, or with colours a choice
// of colours.

// 'use client' makes this component also run in the browser: Base UI keeps whether the menu is open in React state.

import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useRef } from 'react';
import type { MouseEventHandler, ReactElement, RefObject } from 'react';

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
	// Opens the menu with a long press or a right click on its element instead of a click, for an element whose click
	// does something else, such as a tab that leads to its module. It still opens above or below that element, or its
	// anchor. Defaults to false.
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
// element, under the finger, so lifting the finger would pick the tile there. Flipping to above the element, as a menu
// that opens on a click does, keeps the tiles clear of the finger.
const LONG_PRESS_COLLISION_AVOIDANCE = {
	side: 'flip',
	fallbackAxisSide: 'none',
} as const;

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
};

type MenuActionsProps = {
	// The actions and links, top to bottom.
	items: MenuItem[];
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
}: MenuChoiceProps) => (
	<BaseMenu.RadioGroup
		className="menu-choice"
		value={value}
		onValueChange={(next) => onValueChange?.(next as string)}
	>
		{items.map((item) => (
			<BaseMenu.RadioItem
				key={item.label}
				value={item.label}
				label={item.label}
				// A choice is done once picked, so it closes; Base UI's default keeps a radio item's menu open.
				closeOnClick
				className={classNames('menu-item', item.color && 'has-swatch')}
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
const MenuActions = ({ items }: MenuActionsProps) => (
	<>
		{items.map((item) => {
			const className = classNames('menu-item', item.isDanger && 'is-danger', item.color && 'has-swatch');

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
					/>
				) : (
					<MenuActions items={items} />
				)}
			</BaseMenu.Popup>
		</BaseMenu.Positioner>
	</BaseMenu.Portal>
);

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
	// The element of a menu that opens on a long press, so its list opens against that element and not at the finger.
	const contextTriggerRef = useRef<HTMLDivElement>(null);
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
			<BaseContextMenu.Root
				open={open}
				onOpenChange={onOpenChange}
			>
				<BaseContextMenu.Trigger
					ref={contextTriggerRef}
					render={children}
				/>
				<MenuList
					items={items}
					value={value}
					onValueChange={onValueChange}
					layout={layout}
					align={align}
					isAtPointer={isAtPointer}
					isContextMenu
					anchor={anchor ?? contextTriggerRef}
				/>
			</BaseContextMenu.Root>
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
