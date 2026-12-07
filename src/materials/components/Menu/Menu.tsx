'use client';

// Menu is the ⋯ menu: a short list of actions on a row or card, such as "Aanpassen", "Dupliceren" and, last and in
// red, "Verwijderen"; an item that only goes to another page is a link. With a `value` it is a choice instead, the
// picked item marked with a tick (the access of a role in "Beheer": "Bewerken", "Lezen" or "Geen toegang"). It opens
// from the round ⋯ button, or from the one element put in it, such as a cell of a table.

// 'use client' makes this component also run in the browser: Base UI keeps whether the menu is open in React state.

import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { ReactElement } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

// One line in the menu.
export type MenuItem = {
	// The visible text ("Aanpassen"). In a choice it is also the value that is picked.
	label: string;
	// An icon before the text.
	icon?: IconName;
	// Shows the item in red, for the last item when it removes something ("Verwijderen").
	isDanger?: boolean;
	// Shows the item greyed out and not clickable, such as "Omlaag" on the last row. Defaults to false.
	disabled?: boolean;
	// The key that does the same, shown in grey on the right ("⌘D"). Leave it out when there is none.
	shortcut?: string;
	// Where the item goes: it is then a link, so a middle click opens it in a new tab and hovering shows its address.
	// Defaults to none: an action with onClick.
	url?: string;
	// Called when the item is chosen.
	onClick?: () => void;
};

export type MenuProps = {
	// The items, top to bottom.
	items: MenuItem[];
	// Makes the menu a choice: the label of the picked item, which gets a tick ("Lezen").
	value?: string;
	// The one element that opens the menu, such as a cell of a table: Base UI gives it the menu's behaviour. Defaults
	// to the round ⋯ button.
	children?: ReactElement;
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
	// Extra class names on the list, for the consumer's own styling.
	className?: string;
};

// The gap between the trigger and the list, in pixels (Base UI places the list in pixels): spacing(s).
const SIDE_OFFSET = 8;

type MenuItemContentProps = {
	// The line to show.
	item: MenuItem;
};

// What a line of the menu shows, the same for an action, a link and a choice: its icon, its text and its key.
const MenuItemContent = ({ item }: MenuItemContentProps) => (
	<>
		{item.icon && (
			<Icon name={item.icon} />
		)}
		{item.label}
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

// Base UI's Menu handles arrow-key focus, typing a letter to jump to an item, and keeping the list on the screen.
const Menu = ({
	items,
	value,
	children,
	triggerLabel = 'Meer acties',
	open,
	onValueChange,
	onOpenChange,
	isAtPointer = false,
	className,
}: MenuProps) => {
	const isChoice = value !== undefined;
	// A ⋯ menu sits at the right end of a row, so it opens to the left; a choice opens centred under the cell; a menu at
	// the pointer opens to the right of it.
	let align: 'start' | 'center' | 'end' = 'end';

	if (isChoice) {
		align = 'center';
	}

	if (isAtPointer) {
		align = 'start';
	}

	return (
		<BaseMenu.Root
			open={open}
			onOpenChange={(isOpen) => onOpenChange?.(isOpen)}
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

			<BaseMenu.Portal>
				<BaseMenu.Positioner
					className="menu-positioner"
					align={align}
					sideOffset={isAtPointer ? 0 : SIDE_OFFSET}
					arrowPadding={isAtPointer ? 0 : undefined}
				>
					<BaseMenu.Popup
						className={classNames('menu', className)}
						data-colorset="white"
					>
						{isChoice ? (
							<BaseMenu.RadioGroup
								value={value}
								onValueChange={(next) => onValueChange?.(next as string)}
							>
								{items.map((item) => (
									<BaseMenu.RadioItem
										key={item.label}
										value={item.label}
										label={item.label}
										className="menu-item"
									>
										<MenuItemContent item={item} />
										<BaseMenu.RadioItemIndicator className="menu-item-tick">
											<Icon name="check" />
										</BaseMenu.RadioItemIndicator>
									</BaseMenu.RadioItem>
								))}
							</BaseMenu.RadioGroup>
						) : (
							items.map((item) => {
								if (item.url) {
									// A link item leaves its menu open after a click (Base UI's default); a menu that
									// stays on screen while the next page loads would then stay open over it.
									return (
										<BaseMenu.LinkItem
											key={item.label}
											label={item.label}
											closeOnClick
											className={classNames('menu-item', item.isDanger && 'is-danger')}
											render={<Interactive url={item.url} />}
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
										className={classNames('menu-item', item.isDanger && 'is-danger')}
										onClick={item.onClick}
									>
										<MenuItemContent item={item} />
									</BaseMenu.Item>
								);
							})
						)}
					</BaseMenu.Popup>
				</BaseMenu.Positioner>
			</BaseMenu.Portal>
		</BaseMenu.Root>
	);
};

export default Menu;
