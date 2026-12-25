'use client';

// 'use client' makes this component also run in the browser: Base UI keeps whether the menu is open in React state.

import { Drawer } from '@base-ui/react/drawer';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { useRef } from 'react';

import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import IconMark from '@/materials/basics/IconMark/IconMark';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Tag from '@/materials/basics/Tag/Tag';
import VisuallyHidden from '@/materials/basics/VisuallyHidden/VisuallyHidden';

// The gap between the trigger and the list, in pixels (Base UI places the list in pixels): spacing(s).
const SIDE_OFFSET = 8;

// Whether a line shows its icon on a tile: an item with a line under its words.
const hasIconTile = (item) => item.icon !== undefined && item.description !== undefined;

// The classes of a line, the same in the list and the sheet.
const buildItemClassName = (item) => classNames(
	'menu-item',
	item.isDanger && 'is-danger',
	item.checked !== undefined && 'has-switch',
	hasIconTile(item) && 'has-tile',
);

// What a line of the menu shows, the same for an action, a link and a choice: its icon (on a tile with a description),
// its text, how many things wait and its key; or for a colour only its swatch.
const MenuItemContent = ({
	// The line to show.
	item,
}) => {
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
					size={32}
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

// The switch at the end of a setting, which shows whether it is on: in the list and in the sheet.
const MenuItemSwitch = ({
	// Whether the setting is on.
	checked,
}) => (
	<span
		className="menu-item-switch"
		// Marked the way Base UI marks the track and thumb of Switch, so both share one look.
		data-checked={checked ? '' : undefined}
		aria-hidden="true"
	>
		<span
			className="menu-item-switch-thumb"
			data-checked={checked ? '' : undefined}
		/>
	</span>
);

// The items of a choice: picking one ticks it and closes the menu. Base UI ties the heading to the choice as its name.
const MenuChoice = ({
	// The small heading above the items.
	heading,
	// The items to choose from, top to bottom.
	items,
	// The label of the picked item, which gets a tick.
	value,
	// Called with the label of the item picked.
	onValueChange,
}) => (
	<BaseMenu.RadioGroup
		className="menu-choice"
		value={value}
		onValueChange={(next) => onValueChange?.(next)}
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
				className={buildItemClassName(item)}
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
const MenuAction = ({
	// The action, link or setting to show.
	item,
}) => {
	const className = buildItemClassName(item);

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
				<MenuItemSwitch checked={item.checked} />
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
	// A small heading above the actions, which says where they work.
	heading,
	// The actions and links, top to bottom.
	items,
}) => {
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
	// Where the list opens along its trigger. One of 'start', 'center', 'end'.
	align,
	// Whether the list opens at the pointer, against it.
	isAtPointer,
}) => {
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

// One line of the sheet, drawn as in the list. Base UI marks a picked item and a setting that is on with data-checked
// in the list, and the sheet marks them the same way, so both share one look; a screen reader hears a picked item as
// pressed and a setting as a switch.
const MenuSheetItem = ({
	// The line to show.
	item,
	// In a choice, whether it is the picked item, which gets a tick. Leave it out for an action, link or setting.
	isChosen,
	// Called when it is chosen.
	onClick,
}) => {
	const isChecked = isChosen === true || item.checked === true;

	return (
		<Interactive
			className={buildItemClassName(item)}
			url={item.url}
			disabled={item.disabled}
			ariaPressed={isChosen}
			role={item.checked === undefined ? undefined : 'switch'}
			aria-checked={item.checked}
			data-checked={isChecked ? '' : undefined}
			data-disabled={item.disabled ? '' : undefined}
			onClick={onClick}
		>
			<MenuItemContent item={item} />
			{isChosen && (
				<span className="menu-item-tick">
					<Icon name="check" />
				</span>
			)}
			{item.checked !== undefined && <MenuItemSwitch checked={item.checked} />}
		</Interactive>
	);
};

// The menu as a sheet from the bottom (Base UI's Drawer, as Modal's sheet on a phone): its heading, items, actions and
// caption as in the list, then "Annuleren". A finger drags it down to close it, as do Escape and a tap beside it.
const MenuSheet = ({
	items,
	value,
	heading,
	actions,
	caption,
	onValueChange,
	// The element that opens the sheet.
	trigger,
	// What the sheet is called for a screen reader: the name of its trigger.
	label,
	// Whether it is open, when the parent keeps track of that.
	open,
	// Called with the new state every time it opens or closes.
	onOpenChange,
}) => {
	const sheet = useRef(null);

	// A choice picks its item and an action or link does its work, and both close the sheet; a setting flips its switch
	// and stays open, so the switch is seen to move, as in the list. A row closes the sheet itself, a link too: Base
	// UI's close button would give a link the role of a button.
	const handleChoose = (item, event, isChoice) => {
		if (isChoice) {
			onValueChange?.(item.label);
		} else {
			item.onClick?.(event);
		}

		if (item.checked === undefined) {
			sheet.current?.close();
		}
	};

	return (
		<Drawer.Root
			open={open}
			onOpenChange={onOpenChange}
			actionsRef={sheet}
		>
			<Drawer.Trigger render={trigger} />
			<Drawer.Portal>
				<Drawer.Backdrop className="menu-sheet-backdrop" />
				<Drawer.Viewport className="menu-sheet-viewport">
					<Drawer.Popup
						className="menu is-sheet"
						data-colorset="white"
						aria-label={label}
					>
						{heading && <p className="menu-heading">{heading}</p>}
						{items.map((item) => (
							<MenuSheetItem
								key={item.label}
								item={item}
								isChosen={value === undefined ? undefined : item.label === value}
								onClick={(event) => handleChoose(item, event, value !== undefined)}
							/>
						))}
						{actions && (
							<>
								<div
									className="menu-separator"
									role="separator"
								/>
								{actions.map((item) => (
									<MenuSheetItem
										key={item.label}
										item={item}
										onClick={(event) => handleChoose(item, event, false)}
									/>
								))}
							</>
						)}
						{caption && <p className="body is-caption menu-caption">{caption}</p>}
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

/**
 * Menu is a short list that opens from one element, the round ⋯ button or the one put in it: actions, links or a
 * choice, as rows. An action that removes something comes last, in red ("Verwijderen"); a row with a line under its
 * words shows its icon on a tile; a setting that is on or off shows a switch ("Staff ziet dit"); a choice ticks the
 * picked item (the access of a role in "Beheer"); a choice of colours shows them as a grid of round swatches. Any of
 * them may have a small heading above its items ("Toevoegen aan pagina 3"), more actions after them below a line (the
 * closing of an answer in "Berichten"), and a grey line at the bottom ("Alleen de mailboxen die je hebt"). On a phone
 * the same menu can open as a sheet from the bottom instead.
 *
 * Base UI's Menu handles arrow-key focus, typing a letter to jump to an item, and keeping the list on the screen: a
 * list that has no room below its trigger, such as one opened from the bottom of a phone, opens above it.
 */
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
}) => {
	if (isSheet) {
		return (
			<MenuSheet
				items={items}
				value={value}
				heading={heading}
				actions={actions}
				caption={caption}
				onValueChange={onValueChange}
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
	let align = 'end';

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
