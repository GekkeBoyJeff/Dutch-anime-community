'use client';

// TextToolbar is the bar of text tools for an editable text: bold, italic and a link as icons, with any tools the field
// adds, those after them behind a thin line. The link opens its fields under the button, on a phone a sheet from the
// bottom, with the selected words filled in. It works on the editable text that holds the selection.

// 'use client' makes this component also run in the browser: Base UI keeps the bar's keyboard focus there, and the
// component reads the selection there.

import { Toolbar } from '@base-ui/react/toolbar';
import type { BaseUIEvent } from '@base-ui/react/types';
import type { FocusEvent, KeyboardEvent, MouseEvent } from 'react';
import { useState } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Popover from '@/materials/components/Popover/Popover';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One tool the field adds to the bar, such as "Tussenkop".
export type TextToolbarItem = {
	// The name of the tool, shown as its text.
	value: string;
	// An icon before the text ('plus' for a tool that puts something in). Defaults to none.
	icon?: IconName;
	// Whether the tool is switched on now, for a tool that switches ("Lijst" while the cursor is in a list). Leave it
	// out for a tool that does something once.
	isPressed?: boolean;
	// Where the tool stands: before bold, italic and the link ('start') or after them, behind a thin line ('end').
	// Defaults to 'end'.
	position?: 'start' | 'end';
	// Called when the tool is pressed. The selection stays in the text.
	onClick: () => void;
};

export type TextToolbarProps = {
	// The tools the field adds, in order. Defaults to none.
	items?: TextToolbarItem[];
	// Whether the fields of a link are open. The field keeps track of it, so it can open them from somewhere else too
	// (a "/" menu).
	isLinkOpen: boolean;
	// Called with whether the fields of a link open or close.
	onLinkOpenChange: (isOpen: boolean) => void;
	// Called after bold, italic or a link changed the text, so the field reads its HTML back.
	onChange: () => void;
	// The addresses a link may have, the same rule the field cleans its HTML with, so "Toevoegen" never puts in a link
	// the field would drop. Defaults to LINK_ADDRESS_PATTERN.
	linkPattern?: RegExp;
	// The grey example in "Adres", which shows what kind of address a link may have. Defaults to "https://… of /agenda":
	// a web page or a page of this site.
	linkPlaceholder?: string;
	// 'dark': a dark bar of its own, which stands apart over or above the text. 'plain': only the tools, grey, in a row
	// of tools its field or the field's consumer draws (the bottom row of a mail in "Berichten", the bar on a phone's
	// keyboard). Defaults to 'dark'.
	variant?: 'dark' | 'plain';
};

// The addresses a link in an editable text may have: a web page, an e-mail address or a page of this site. A field
// cleans its HTML with the same rule, or with a narrower one it gives the bar as linkPattern, so a javascript: link,
// which would run code when clicked, never gets in.
export const LINK_ADDRESS_PATTERN = /^(?:https?:|mailto:|\/)/i;

// Where a link goes: the editable element and the selection in it when the link's fields opened.
type TextToolbarLinkTarget = {
	host: HTMLElement;
	range: Range;
};

// The link being written: where it goes, and what its two fields hold.
type TextToolbarLinkDraft = {
	target?: TextToolbarLinkTarget;
	text: string;
	address: string;
};

// A press on a tool keeps the focus and the selection in the text, which pressing a button would otherwise take away.
const keepSelection = (event: MouseEvent<HTMLElement>) => event.preventDefault();

type TextToolbarToolProps = {
	// The tool the field adds.
	item: TextToolbarItem;
};

// A tool the field adds: its icon and its name, pressed while it is switched on.
const TextToolbarTool = ({ item }: TextToolbarToolProps) => (
	<Toolbar.Button
		render={(
			<Interactive
				ariaPressed={item.isPressed}
				onMouseDown={keepSelection}
				onClick={item.onClick}
			>
				{item.icon && <Icon name={item.icon} />}
				{item.value}
			</Interactive>
		)}
	/>
);

// The fields of the link stand in a panel or a sheet outside the bar on the screen, but React passes their events up
// through the bar, where Base UI's Toolbar would take an arrow key to move to another tool, and select the whole text
// of a field that gets the focus. For an event from outside the bar's own element, preventBaseUIHandler skips the
// Toolbar's handler without stopping the event: Base UI's escape hatch, since Toolbar has no prop for this.
const handleOutsideEvent = (event: BaseUIEvent<FocusEvent<HTMLDivElement> | KeyboardEvent<HTMLDivElement>>) => {
	if (!event.currentTarget.contains(event.target as Node)) {
		event.preventBaseUIHandler();
	}
};

// The selection in an editable text, kept apart so the fields of the link can take the focus. Nothing when the
// selection is not in an editable text.
const findLinkTarget = (): TextToolbarLinkTarget | undefined => {
	const selection = window.getSelection();

	if (!selection || selection.rangeCount === 0) {
		return undefined;
	}

	const range = selection.getRangeAt(0);
	const node = range.commonAncestorContainer;
	const element = node instanceof HTMLElement ? node : node.parentElement;
	const host = element?.closest<HTMLElement>('[contenteditable="true"]');

	return host
		? {
			host,
			range: range.cloneRange(),
		}
		: undefined;
};

// A new link at the selection: the selected words fill "Tekst".
const createLinkDraft = (): TextToolbarLinkDraft => {
	const target = findLinkTarget();

	return {
		target,
		text: target?.range.toString() ?? '',
		address: '',
	};
};

// The address as a link takes it: a web address typed without https:// ("discord.com/users/…") gets it in front.
// Undefined when nothing is typed, or when the address is not one the field allows (linkPattern): "/agenda" in a field
// for web pages and e-mail addresses only.
const toLinkAddress = (typed: string, linkPattern: RegExp): string | undefined => {
	const trimmed = typed.trim();

	if (trimmed === '') {
		return undefined;
	}

	const address = LINK_ADDRESS_PATTERN.test(trimmed) ? trimmed : `https://${trimmed}`;

	return linkPattern.test(address) ? address : undefined;
};

// Puts the link where the selection was: on the selected words while the text is still theirs, so bold inside them
// stays, or as new words in their place. document.execCommand is old, but still the one browser call that changes
// the selected words (a link, bold, italic) and keeps the browser's own undo working.
const insertLink = (target: TextToolbarLinkTarget, text: string, url: string) => {
	const selection = window.getSelection();

	target.host.focus();
	selection?.removeAllRanges();
	selection?.addRange(target.range);

	if (!target.range.collapsed && text === target.range.toString()) {
		document.execCommand('createLink', false, url);
		return;
	}

	const link = document.createElement('a');

	link.setAttribute('href', url);
	link.textContent = text;
	document.execCommand('insertHTML', false, link.outerHTML);
};

// Base UI's Toolbar moves the keyboard focus between the tools with the arrow keys, and the Tab key in and out of the
// bar at once.
const TextToolbar = ({
	items = [],
	isLinkOpen,
	onLinkOpenChange,
	onChange,
	linkPattern = LINK_ADDRESS_PATTERN,
	linkPlaceholder = 'https://… of /agenda',
	variant = 'dark',
}: TextToolbarProps) => {
	const [wasLinkOpen, setWasLinkOpen] = useState(false);
	const [link, setLink] = useState<TextToolbarLinkDraft>({
		text: '',
		address: '',
	});
	const startItems = items.filter((item) => item.position === 'start');
	const endItems = items.filter((item) => item.position !== 'start');
	const linkAddress = toLinkAddress(link.address, linkPattern);
	const isLinkComplete = Boolean(link.target) && link.text.trim() !== '' && linkAddress !== undefined;

	// The fields open from "Link" or from the field itself (a "/" menu), so the selection is read in the render in which
	// they open, while it is still in the text: React's pattern for state that follows a prop, set during the render.
	if (isLinkOpen !== wasLinkOpen) {
		setWasLinkOpen(isLinkOpen);

		if (isLinkOpen) {
			setLink(createLinkDraft());
		}
	}

	const handleFormat = (command: 'bold' | 'italic') => {
		document.execCommand(command);
		onChange();
	};

	const handleAddLink = () => {
		if (!link.target || !linkAddress) {
			return;
		}

		insertLink(link.target, link.text, linkAddress);
		onChange();
		onLinkOpenChange(false);
	};

	return (
		<Toolbar.Root
			className={classNames('text-toolbar', `is-${variant}`)}
			aria-label="Opmaak"
			data-colorset={variant === 'dark' ? 'dark' : undefined}
			onFocus={handleOutsideEvent}
			onKeyDown={handleOutsideEvent}
		>
			{startItems.map((item) => (
				<TextToolbarTool
					key={item.value}
					item={item}
				/>
			))}
			<Toolbar.Button
				render={(
					<Interactive
						icon="bold"
						value="Vet"
						onMouseDown={keepSelection}
						onClick={() => handleFormat('bold')}
					/>
				)}
			/>
			<Toolbar.Button
				render={(
					<Interactive
						icon="italic"
						value="Schuin"
						onMouseDown={keepSelection}
						onClick={() => handleFormat('italic')}
					/>
				)}
			/>
			<Popover
				open={isLinkOpen}
				trigger={(
					<Toolbar.Button
						render={(
							<Interactive
								icon="link"
								value="Link"
								onMouseDown={keepSelection}
							/>
						)}
					/>
				)}
				title="Link"
				confirmLabel="Toevoegen"
				isConfirmDisabled={!isLinkComplete}
				onConfirm={handleAddLink}
				onOpenChange={onLinkOpenChange}
			>
				<Field label="Tekst">
					<TextInput
						size="small"
						value={link.text}
						onChange={(event) => setLink({
							...link,
							text: event.target.value,
						})}
					/>
				</Field>
				<Field label="Adres">
					<TextInput
						size="small"
						inputMode="url"
						placeholder={linkPlaceholder}
						value={link.address}
						onChange={(event) => setLink({
							...link,
							address: event.target.value,
						})}
					/>
				</Field>
			</Popover>
			{endItems.length > 0 && <Toolbar.Separator className="text-toolbar-line" />}
			{endItems.map((item) => (
				<TextToolbarTool
					key={item.value}
					item={item}
				/>
			))}
		</Toolbar.Root>
	);
};

export default TextToolbar;
