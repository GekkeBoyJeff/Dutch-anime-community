'use client';

// TextToolbar is the bar of text tools for an editable text: bold, italic and a link, with any tools the field adds, as
// words or as icons. "Link" opens the fields of a link under the button, on a phone a sheet from the bottom, with the
// selected words filled in. It works on the editable text that holds the selection, so one bar can serve several.

// 'use client' makes this component also run in the browser: Base UI keeps the bar's keyboard focus and the link's
// popup there, and the component reads the screen's width and the selection there.

import { Popover } from '@base-ui/react/popover';
import { Toolbar } from '@base-ui/react/toolbar';
import type { MouseEvent } from 'react';
import { useState } from 'react';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import Button from '@/materials/basics/Button/Button';
import type { IconName } from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';
import Title from '@/materials/basics/Title/Title';
import Modal from '@/materials/components/Modal/Modal';
import Field from '@/materials/forms/Field/Field';
import TextInput from '@/materials/forms/TextInput/TextInput';

// One tool the field adds to the bar, such as "Tussenkop".
export type TextToolbarItem = {
	// The name of the tool, shown as its text, or with an icon read out by a screen reader.
	value: string;
	// The icon shown instead of the name, for a tool a picture says better ("Afbeelding"). Defaults to none: the name.
	icon?: IconName;
	// Whether the tool is switched on now, for a tool that switches ("Lijst" while the cursor is in a list). Leave it
	// out for a tool that does something once.
	isPressed?: boolean;
	// Where the tool stands: before bold, italic and "Link" ('start') or after them ('end'). Defaults to 'end'.
	position?: 'start' | 'end';
	// Called when the tool is pressed. The selection stays in the text.
	onClick: () => void;
};

// How bold, italic and "Link" show: as words ("B", "I", "Link") or as icons.
type TextToolbarVariant = 'text' | 'icon';

export type TextToolbarProps = {
	// The tools the field adds, in order. Defaults to none.
	items?: TextToolbarItem[];
	// How bold, italic and "Link" show: as words ('text') or as icons ('icon'), for a bar of icons such as the one under
	// an answer in "Berichten". Defaults to 'text'.
	variant?: TextToolbarVariant;
	// Whether the fields of a link are open. The field keeps track of it, so it can open them from somewhere else too
	// (a "/" menu).
	isLinkOpen: boolean;
	// Called with whether the fields of a link open or close.
	onLinkOpenChange: (isOpen: boolean) => void;
	// Called after bold, italic or a link changed the text, so the field reads its HTML back. Defaults to none: a bar that
	// serves several texts leaves it to each text, which reads itself back on the input event the browser fires for
	// these changes too (a plain RichTextField).
	onChange?: () => void;
	// The addresses a link may have, the same rule the field cleans its HTML with, so "Toevoegen" never puts in a link
	// the field would drop. Defaults to LINK_ADDRESS_PATTERN.
	linkPattern?: RegExp;
	// The grey example in "Adres", which shows what kind of address a link may have. Defaults to "https://… of /agenda":
	// a web page or a page of this site.
	linkPlaceholder?: string;
};

// The addresses a link in an editable text may have: a web page, an e-mail address or a page of this site. A field
// cleans its HTML with the same rule, or with a narrower one it gives the bar as linkPattern, so a javascript: link,
// which would run code when clicked, never gets in.
export const LINK_ADDRESS_PATTERN = /^(?:https?:|mailto:|\/)/i;

// The gap between "Link" and its popup, in pixels (Base UI places the popup in pixels): spacing(s).
const SIDE_OFFSET = 8;

// How one of the bar's own tools shows: its word, or its icon with the word as the name a screen reader reads out.
type TextToolbarTool = {
	value: string;
	icon?: IconName;
	ariaLabel?: string;
};

// Bold, italic and "Link" in each variant.
const FORMAT_TOOLS: Record<TextToolbarVariant, Record<'bold' | 'italic' | 'link', TextToolbarTool>> = {
	text: {
		bold: {
			value: 'B',
			ariaLabel: 'Vet',
		},
		italic: {
			value: 'I',
			ariaLabel: 'Schuin',
		},
		link: { value: 'Link' },
	},
	icon: {
		bold: {
			value: 'Vet',
			icon: 'bold',
		},
		italic: {
			value: 'Schuin',
			icon: 'italic',
		},
		link: {
			value: 'Link',
			icon: 'link',
		},
	},
};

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

type TextToolbarLinkFieldsProps = {
	// The link being written.
	link: TextToolbarLinkDraft;
	// The grey example in "Adres".
	placeholder: string;
	// Called with the link as its fields change.
	onLinkChange: (link: TextToolbarLinkDraft) => void;
};

// The two fields of a link, "Tekst" and "Adres": the same in the popup under the button and in the sheet on a phone.
const TextToolbarLinkFields = ({
	link,
	placeholder,
	onLinkChange,
}: TextToolbarLinkFieldsProps) => (
	<>
		<Field label="Tekst">
			<TextInput
				size="small"
				value={link.text}
				onChange={(event) => onLinkChange({
					...link,
					text: event.target.value,
				})}
			/>
		</Field>
		<Field label="Adres">
			<TextInput
				size="small"
				inputMode="url"
				placeholder={placeholder}
				value={link.address}
				onChange={(event) => onLinkChange({
					...link,
					address: event.target.value,
				})}
			/>
		</Field>
	</>
);

// Base UI's Toolbar moves the keyboard focus between the tools with the arrow keys, and the Tab key in and out of the
// bar at once. The popup of the link and the sheet stand outside the bar, so the arrow keys in their fields stay
// with the text typed there.
const TextToolbar = ({
	items = [],
	variant = 'text',
	isLinkOpen,
	onLinkOpenChange,
	onChange,
	linkPattern = LINK_ADDRESS_PATTERN,
	linkPlaceholder = 'https://… of /agenda',
}: TextToolbarProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const [wasLinkOpen, setWasLinkOpen] = useState(false);
	const [link, setLink] = useState<TextToolbarLinkDraft>({
		text: '',
		address: '',
	});
	const tools = FORMAT_TOOLS[variant];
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
		onChange?.();
	};

	const handleAddLink = () => {
		if (!link.target || !linkAddress) {
			return;
		}

		insertLink(link.target, link.text, linkAddress);
		onChange?.();
		onLinkOpenChange(false);
	};

	return (
		<Popover.Root
			// On a phone the link opens in the sheet instead, so the popup stays closed there.
			open={isLinkOpen && !isPhone}
			onOpenChange={(isOpen) => onLinkOpenChange(isOpen)}
		>
			<Toolbar.Root
				className="text-toolbar"
				aria-label="Opmaak"
				data-colorset="dark"
			>
				{startItems.map((item) => (
					<Toolbar.Button
						key={item.value}
						render={(
							<Interactive
								value={item.value}
								icon={item.icon}
								ariaPressed={item.isPressed}
								onMouseDown={keepSelection}
								onClick={item.onClick}
							/>
						)}
					/>
				))}
				<Toolbar.Button
					render={(
						<Interactive
							value={tools.bold.value}
							icon={tools.bold.icon}
							ariaLabel={tools.bold.ariaLabel}
							onMouseDown={keepSelection}
							onClick={() => handleFormat('bold')}
						/>
					)}
				/>
				<Toolbar.Button
					render={(
						<Interactive
							className="is-italic"
							value={tools.italic.value}
							icon={tools.italic.icon}
							ariaLabel={tools.italic.ariaLabel}
							onMouseDown={keepSelection}
							onClick={() => handleFormat('italic')}
						/>
					)}
				/>
				{isPhone ? (
					<Toolbar.Button
						render={(
							<Interactive
								value={tools.link.value}
								icon={tools.link.icon}
								ariaExpanded={isLinkOpen}
								onMouseDown={keepSelection}
								onClick={() => onLinkOpenChange(true)}
							/>
						)}
					/>
				) : (
					<Toolbar.Button
						render={(
							<Popover.Trigger
								render={(
									<Interactive
										value={tools.link.value}
										icon={tools.link.icon}
										onMouseDown={keepSelection}
									/>
								)}
							/>
						)}
					/>
				)}
				{endItems.map((item) => (
					<Toolbar.Button
						key={item.value}
						render={(
							<Interactive
								value={item.value}
								icon={item.icon}
								ariaPressed={item.isPressed}
								onMouseDown={keepSelection}
								onClick={item.onClick}
							/>
						)}
					/>
				))}
			</Toolbar.Root>

			{isPhone ? (
				<Modal
					open={isLinkOpen}
					title="Link"
					confirmLabel="Toevoegen"
					isConfirmDisabled={!isLinkComplete}
					onConfirm={handleAddLink}
					onClose={() => onLinkOpenChange(false)}
				>
					<TextToolbarLinkFields
						link={link}
						placeholder={linkPlaceholder}
						onLinkChange={setLink}
					/>
				</Modal>
			) : (
				<Popover.Portal>
					<Popover.Positioner
						className="text-toolbar-link"
						side="bottom"
						align="start"
						sideOffset={SIDE_OFFSET}
					>
						<Popover.Popup
							className="text-toolbar-link-popup"
							data-colorset="white"
							// After "Toevoegen" the focus stays in the text; after "Annuleren" or Escape it goes back to "Link".
							finalFocus={() => !(document.activeElement instanceof HTMLElement && document.activeElement.isContentEditable)}
						>
							<Title
								value="Link"
								size={4}
								element={Popover.Title}
							/>
							<TextToolbarLinkFields
								link={link}
								placeholder={linkPlaceholder}
								onLinkChange={setLink}
							/>
							<div className="text-toolbar-link-actions">
								<Button
									variant="outline"
									size="small"
									value="Annuleren"
									onClick={() => onLinkOpenChange(false)}
								/>
								<Button
									size="small"
									value="Toevoegen"
									disabled={!isLinkComplete}
									onClick={handleAddLink}
								/>
							</div>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			)}
		</Popover.Root>
	);
};

export default TextToolbar;
