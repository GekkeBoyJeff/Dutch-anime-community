'use client';

// Menu is a short list that opens from one element, the round ⋯ button or the one put in it: actions, links or a
// choice, as rows. An action that removes something comes last, in red ("Verwijderen"); a row with a line under its
// words shows its icon on a tile; a setting that is on or off shows a switch ("Staff ziet dit"); a choice ticks the
// picked item (the access of a role in "Beheer"); a choice of colours shows them as a grid of round swatches. Any of
// them may have a small heading above its items ("Toevoegen aan pagina 3"), more actions after them below a line (the
// closing of an answer in "Berichten"), and a grey line at the bottom ("Alleen de mailboxen die je hebt"). A menu of
// actions can open as a sheet from the bottom instead, on a phone.

// 'use client' makes this component also run in the browser: Base UI keeps whether the menu is open in React state.

import { Drawer } from '@base-ui/react/drawer';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useRef } from 'react';
import type { MouseEventHandler, ReactElement } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// One line in the menu.
export type MenuItem = {
	// The visible text ("Aanpassen"). In a choice it is also the value that is picked.
	label: string;
	// An icon before the text; on a tile when the item has a description.
	icon?: IconName;
	// A colour (#rrggbb), shown as a round swatch in place of the icon and the text, for a choice of colours: a menu
	// whose items have one lays them out as a grid of swatches. The text is then only read out by screen readers. Leave
	// it out for anything else.
	color?: string;
	// A line under the text on what the item does ("Bij Praktisch van Zomer 2027"). Defaults to none.
	description?: string;
	// How many things wait behind the item, beside its name ("Concepten 1"). Leave it out when nothing waits.
	count?: number;
	// Makes the item a setting that is on or off, with a switch at its end that shows which; choosing it calls
	// onClick, which flips the setting. The menu stays open, so the switch is seen to move. Defaults to none: an action.
	checked?: boolean;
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
	onClick?: MouseEventHandler<HTMLElement>;
};

export type MenuProps = {
	// The items, top to bottom.
	items: MenuItem[];
	// Makes the menu a choice: the label of the picked item, which gets a tick ("Lezen").
	value?: string;
	// A small heading above the items, which says what is chosen ("Afsluiting van deze mail") or where the actions
	// work ("Toevoegen aan pagina 3"). Defaults to none.
	heading?: string;
	// More actions and links after the items, below a line ("Aanpassen in deze mail"). Defaults to none.
	actions?: MenuItem[];
	// A grey line at the bottom, below a line, on what the menu holds ("Alleen de mailboxen die je hebt"). Defaults to
	// none.
	caption?: string;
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
	// Opens the menu as a sheet from the bottom instead of a list under its trigger: each item a large row with its icon
	// and words, an action or a link, and "Annuleren" under them. The sheet leaves out what only the list shows: a
	// description, count, key, switch, colour, tick, heading, the actions after the items and the caption. For the ⋯
	// menu of a page that stands on its own on a phone, such as an open conversation, whose page passes whether it is on
	// a phone. Defaults to false.
	isSheet?: boolean;
};

// The gap between the trigger and the list, in pixels (Base UI places the list in pixels): spacing(s).
const SIDE_OFFSET = 8;

type MenuItemContentProps = {
	// The line to show.
	item: MenuItem;
};

type MenuChoiceProps = {
	// The small heading above the items. Defaults to none.
	heading?: string;
	// The items to choose from, top to bottom.
	items: MenuItem[];
	// The label of the picked item, which gets a tick.
	value: string;
	// Called with the label of the item picked.
	onValueChange?: (value: string) => void;
};

type MenuActionProps = {
	// The action, link or setting to show.
	item: MenuItem;
};

type MenuActionsProps = {
	// A small heading above the actions, which says where they work. Defaults to none.
	heading?: string;
	// The actions and links, top to bottom.
	items: MenuItem[];
};

type MenuListProps = {
	// The items, top to bottom.
	items: MenuItem[];
	// The label of the picked item, for a choice. Leave it out for a menu of actions or pages.
	value?: string;
	// The small heading above the items.
	heading?: string;
	// The actions after the items, below a line.
	actions?: MenuItem[];
	// The grey line at the bottom, below a line.
	caption?: string;
	// Called with the label of the item picked in a choice.
	onValueChange?: (value: string) => void;
	// Where the list opens along its trigger.
	align: 'start' | 'center' | 'end';
	// Whether the list opens at the pointer, against it.
	isAtPointer: boolean;
};

// Whether a line shows its icon on a tile: an item with a line under its words.
const hasIconTile = (item: MenuItem): boolean => item.icon !== undefined && item.description !== undefined;

// What a line of the menu shows, the same for an action, a link and a choice: its icon (on a tile with a description),
// its text, how many things wait and its key; or for a colour only its swatch.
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
			{item.icon && hasIconTile(item) && (
				<IconMark
					icon={item.icon}
					size="s"
					tone={item.isDanger ? 'red' : 'muted'}
					shape="square"
				/>
			)}
			{item.icon && !hasIconTile(item) && (
				<Icon name={item.icon} />
			)}
			{item.description === undefined && item.label}
			{item.description !== undefined && (
				<span className="menu-item-text">
					{item.label}
					<span className="menu-item-description">{item.description}</span>
				</span>
			)}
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

// The items of a choice: picking one ticks it and closes the menu. Base UI ties the heading to the choice as its name.
const MenuChoice = ({
	heading,
	items,
	value,
	onValueChange,
}: MenuChoiceProps) => (
	<BaseMenu.RadioGroup
		className="menu-choice"
		value={value}
		onValueChange={(next) => onValueChange?.(next as string)}
	>
		{heading && (
			<BaseMenu.GroupLabel className="menu-heading">{heading}</BaseMenu.GroupLabel>
		)}
		{items.map((item) => (
			<BaseMenu.RadioItem
				key={item.label}
				value={item.label}
				label={item.label}
				// A choice is done once picked, so it closes; Base UI's default keeps a radio item's menu open.
				closeOnClick
				className={classNames('menu-item', hasIconTile(item) && 'has-tile')}
			>
				<MenuItemContent item={item} />
				<BaseMenu.RadioItemIndicator className="menu-item-tick">
					<Icon name="check" />
				</BaseMenu.RadioItemIndicator>
			</BaseMenu.RadioItem>
		))}
	</BaseMenu.RadioGroup>
);

// One item of a menu of actions and links: a link goes to its page, an action calls its onClick, and a setting flips
// its switch.
const MenuAction = ({ item }: MenuActionProps) => {
	const className = classNames(
		'menu-item',
		item.isDanger && 'is-danger',
		item.checked !== undefined && 'has-switch',
		hasIconTile(item) && 'has-tile',
	);

	if (item.checked !== undefined) {
		// Base UI's checkbox item has the menuitemcheckbox role, so a screen reader says whether it is on.
		return (
			<BaseMenu.CheckboxItem
				label={item.label}
				checked={item.checked}
				disabled={item.disabled}
				className={className}
				onClick={item.onClick}
			>
				<MenuItemContent item={item} />
				<span
					className="menu-item-switch"
					// Marked the way Base UI marks the track and thumb of Switch, so both share one look.
					data-checked={item.checked ? '' : undefined}
					aria-hidden="true"
				>
					<span
						className="menu-item-switch-thumb"
						data-checked={item.checked ? '' : undefined}
					/>
				</span>
			</BaseMenu.CheckboxItem>
		);
	}

	if (item.url) {
		// A link item leaves its menu open after a click (Base UI's default); a menu that stays on screen while the next
		// page loads would then stay open over it.
		return (
			<BaseMenu.LinkItem
				label={item.label}
				closeOnClick
				className={className}
				render={<Interactive url={item.url} />}
			>
				<MenuItemContent item={item} />
			</BaseMenu.LinkItem>
		);
	}

	return (
		<BaseMenu.Item
			label={item.label}
			disabled={item.disabled}
			className={className}
			onClick={item.onClick}
		>
			<MenuItemContent item={item} />
		</BaseMenu.Item>
	);
};

// The items of a menu of actions and links, with the heading above them when there is one. Base UI ties the heading to
// the items under it as their name.
const MenuActions = ({
	heading,
	items,
}: MenuActionsProps) => {
	if (!heading) {
		return items.map((item) => (
			<MenuAction
				key={item.label}
				item={item}
			/>
		));
	}

	return (
		<BaseMenu.Group>
			<BaseMenu.GroupLabel className="menu-heading">{heading}</BaseMenu.GroupLabel>
			{items.map((item) => (
				<MenuAction
					key={item.label}
					item={item}
				/>
			))}
		</BaseMenu.Group>
	);
};

// The list that opens against the menu's own element: its items as actions, links or a choice.
const MenuList = ({
	items,
	value,
	heading,
	actions,
	caption,
	onValueChange,
	align,
	isAtPointer,
}: MenuListProps) => {
	// Colours are a grid of swatches instead of rows.
	const hasSwatches = items.some((item) => item.color !== undefined);

	return (
		<BaseMenu.Portal>
			<BaseMenu.Positioner
				className="menu-positioner"
				align={align}
				sideOffset={isAtPointer ? 0 : SIDE_OFFSET}
				alignOffset={0}
				arrowPadding={isAtPointer ? 0 : undefined}
			>
				<BaseMenu.Popup
					className={classNames('menu', hasSwatches && 'has-swatches')}
					data-colorset="white"
				>
					{value !== undefined ? (
						<MenuChoice
							heading={heading}
							items={items}
							value={value}
							onValueChange={onValueChange}
						/>
					) : (
						<MenuActions
							heading={heading}
							items={items}
						/>
					)}
					{actions && (
						<>
							<BaseMenu.Separator className="menu-separator" />
							<MenuActions items={actions} />
						</>
					)}
					{caption && <p className="body is-caption menu-caption">{caption}</p>}
				</BaseMenu.Popup>
			</BaseMenu.Positioner>
		</BaseMenu.Portal>
	);
};

type MenuSheetProps = {
	// The actions, top to bottom.
	items: MenuItem[];
	// The element that opens the sheet.
	trigger: ReactElement;
	// What the sheet is called for a screen reader: the name of its trigger.
	label: string;
	// Whether it is open, when the parent keeps track of that.
	open?: boolean;
	// Called with the new state every time it opens or closes.
	onOpenChange?: (open: boolean) => void;
};

// The items as a sheet from the bottom (Base UI's Drawer, as Modal's sheet on a phone): each a large row that does its
// action or goes to its page and closes the sheet, then "Annuleren". A finger drags it down to close it, as do Escape
// and a tap beside it.
const MenuSheet = ({
	items,
	trigger,
	label,
	open,
	onOpenChange,
}: MenuSheetProps) => {
	const actions = useRef<Drawer.Root.Actions>(null);

	return (
		<Drawer.Root
			open={open}
			onOpenChange={onOpenChange}
			actionsRef={actions}
		>
			<Drawer.Trigger render={trigger} />
			<Drawer.Portal>
				<Drawer.Backdrop className="menu-sheet-backdrop" />
				<Drawer.Viewport className="menu-sheet-viewport">
					<Drawer.Popup
						className="menu-sheet"
						data-colorset="white"
						aria-label={label}
					>
						{items.map((item) => (
							<Interactive
								key={item.label}
								className={classNames('menu-sheet-item', item.isDanger && 'is-danger')}
								url={item.url}
								disabled={item.disabled}
								// Closes the sheet itself, a link too: Base UI's close button would give a link the role of a button.
								onClick={(event) => {
									item.onClick?.(event);
									actions.current?.close();
								}}
							>
								{item.icon && <Icon name={item.icon} />}
								{item.label}
							</Interactive>
						))}
						<Drawer.Close
							render={(
								<Interactive
									className="menu-sheet-cancel"
									value="Annuleren"
								/>
							)}
						/>
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.Root>
	);
};

// Base UI's Menu handles arrow-key focus, typing a letter to jump to an item, and keeping the list on the screen: a
// list that has no room below its trigger, such as one opened from the bottom of a phone, opens above it.
const Menu = ({
	items,
	value,
	heading,
	actions,
	caption,
	children,
	triggerLabel = 'Meer acties',
	open,
	onValueChange,
	onOpenChange,
	isAtPointer = false,
	isSheet = false,
}: MenuProps) => {
	if (isSheet) {
		return (
			<MenuSheet
				items={items}
				trigger={children ?? (
					<Button
						variant="secondary"
						icon="dots"
						ariaLabel={triggerLabel}
					/>
				)}
				label={triggerLabel}
				open={open}
				onOpenChange={onOpenChange}
			/>
		);
	}

	// A ⋯ menu sits at the right end of a row, so it opens to the left; a choice opens centred on its element; a menu
	// at the pointer opens to the right of it.
	let align: 'start' | 'center' | 'end' = 'end';

	if (value !== undefined) {
		align = 'center';
	}

	if (isAtPointer) {
		align = 'start';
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
						icon="dots"
						ariaLabel={triggerLabel}
					/>
				)}
			/>
			<MenuList
				items={items}
				value={value}
				heading={heading}
				actions={actions}
				caption={caption}
				onValueChange={onValueChange}
				align={align}
				isAtPointer={isAtPointer}
			/>
		</BaseMenu.Root>
	);
};

export default Menu;
