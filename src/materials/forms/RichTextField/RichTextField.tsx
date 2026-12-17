'use client';

// RichTextField is a few lines of text with bold, italic and links to a web page or an e-mail address, under a
// TextToolbar; its HTML is cleaned. A token is a stand-in the text may hold, such as the name of whoever answers: the
// field shows it as a chip and stores it as its text ("{name}"), and its tool ("+ Naam") stands at the end of the bar.
// From the tablet up the field is a box with its dark bar inside, at the top; on a phone it is flat, with a light bar
// above the text, which stands on the keyboard while the field has focus, with "Klaar" to close it. Plain, it is only
// the text, without a box, for a field that draws its own box around it (the answer in "Berichten", with its closing);
// its bar then shows only while words are selected, or always in a row of tools its consumer gives it (barTarget). Read
// only, it shows the text with its chips on a filled surface, without a bar. A picture that always goes with the text,
// such as the banner under a closing, stands under it inside the field, with a lock: nobody can change or take it out.

// The field is as tall as what is typed, unless its consumer gives `.rich-text-field` a smallest or largest height: the
// text then fills that height, and scrolls inside it once it is longer.

// 'use client' makes this component also run in the browser: the browser holds the text while someone types, and the
// component follows the keyboard there.

import DOMPurify from 'isomorphic-dompurify';
import type { ClipboardEvent, KeyboardEvent, MouseEvent } from 'react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { PHONE_QUERY } from '@/design-system/breakpoints.mjs';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { classNames } from '@/lib/classNames';
import Button from '@/materials/basics/Button/Button';
import Icon from '@/materials/basics/Icon/Icon';
import Media from '@/materials/basics/Media/Media';
import type { MediaProps } from '@/materials/basics/Media/Media';
import TextToolbar from '@/materials/forms/TextToolbar/TextToolbar';
import type { TextToolbarItem, TextToolbarProps } from '@/materials/forms/TextToolbar/TextToolbar';

// A stand-in the text may hold, put in by a tool of its own.
export type RichTextToken = {
	// The text of its chip in the field, and of its tool ("Naam").
	value: string;
	// What it stands for in the stored HTML ("{name}").
	text: string;
};

export type RichTextFieldProps = {
	// The text as simple HTML (<p>, <br>, <strong>, <em>, <a>), each token as its text.
	value: string;
	// Called with the cleaned HTML after every change; empty when no text is left.
	onValueChange: (html: string) => void;
	// The name a screen reader reads out for the text ("Afsluiting").
	ariaLabel: string;
	// The stand-ins the text may hold, each with a tool at the start of the bar that puts it in. Defaults to none.
	tokens?: RichTextToken[];
	// The grey text shown while nothing is typed ("Schrijf een antwoord aan Anouk"). Defaults to none.
	placeholder?: string;
	// 'field': the text with its own bar, from the tablet up in a box with the bar inside, on a phone flat under it.
	// 'plain': only the text, without a box, inside a box its consumer draws; the bar stands just above words while they
	// are selected, on a phone on the keyboard. Defaults to 'field'.
	variant?: 'field' | 'plain';
	// Where the bar of a plain text stands, always, without "Klaar": an element in a row of tools its consumer draws
	// (the bottom row of a mail in "Berichten"); null while that element is not there yet. Defaults to none: the bar
	// stands as the variant says.
	barTarget?: HTMLElement | null;
	// Shows the text and its chips without a bar and without typing, on a filled surface, for someone who may only read
	// it. Defaults to false.
	isReadOnly?: boolean;
	// A picture that always stands under the text, inside the field, and that nobody can change or take out, such as the
	// banner under a closing; its caption says so, after a lock. Its width and shape come from its className, the
	// consumer's class for that picture. Defaults to none.
	media?: MediaProps;
};

// What the text may hold: lines, paragraphs, bold, italic and links, and no styles, pictures or scripts. Bold and
// italic in both spellings, because the browser's own commands make <b> and <i>.
const ALLOWED_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'a'];

// The addresses a link in the text may have: a web page over https or an e-mail address. The text leaves the site (it
// goes out in a mail), so a page of this site ("/agenda") would lead nowhere, and a javascript: link never gets in. The
// bar's link fields take the same rule, and mail-sync cleans what it sends with it too.
const RICH_TEXT_LINK_PATTERN = /^(?:https:|mailto:)/i;

// The grey example in the link's "Adres", which shows the addresses above.
const RICH_TEXT_LINK_PLACEHOLDER = 'https://… of mailto:…';

// The class of a token's chip, by which the field finds it again when it reads its text back.
const TOKEN_CLASS = 'rich-text-field-token';

// The HTML cleaned: only the tags above, and only a link to an address of LINK_PATTERN; a link to any other address
// keeps its words.
const cleanHtml = (html: string): string => DOMPurify.sanitize(html, {
	ALLOWED_TAGS,
	ALLOWED_ATTR: ['href'],
	ALLOWED_URI_REGEXP: RICH_TEXT_LINK_PATTERN,
});

// A token's chip: one piece the cursor steps over, which keeps what it stands for.
const createTokenChip = (token: RichTextToken): HTMLElement => {
	const chip = document.createElement('span');

	chip.className = TOKEN_CLASS;
	chip.contentEditable = 'false';
	chip.dataset.token = token.text;
	chip.textContent = token.value;

	return chip;
};

// The text pieces of an element, in reading order.
const findTextNodes = (root: HTMLElement): Text[] => {
	const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
	const nodes: Text[] = [];

	while (walker.nextNode()) {
		nodes.push(walker.currentNode as Text);
	}

	return nodes;
};

// The stored HTML as the field shows it: cleaned, with every token's text as its chip. Only the text is searched, so a
// token's text inside an address stays as it is. The HTML is read in a document of its own, where nothing runs.
const toFieldHtml = (html: string, tokens: RichTextToken[]): string => {
	const body = new DOMParser().parseFromString(cleanHtml(html), 'text/html').body;

	for (const token of tokens) {
		for (const node of findTextNodes(body)) {
			const parts = node.data.split(token.text);

			if (parts.length > 1) {
				node.replaceWith(...parts.flatMap((part, index) => (index === 0 ? [part] : [createTokenChip(token), part])));
			}
		}
	}

	return body.innerHTML;
};

// The field's HTML as it is stored: each chip back to the text it stands for, cleaned, without the line breaks a
// browser leaves at the end; empty when no text is left.
const readFieldHtml = (element: HTMLElement): string => {
	const copy = element.cloneNode(true) as HTMLElement;

	for (const chip of copy.querySelectorAll<HTMLElement>(`.${TOKEN_CLASS}`)) {
		chip.replaceWith(chip.dataset.token ?? '');
	}

	if ((copy.textContent ?? '').trim() === '') {
		return '';
	}

	return cleanHtml(copy.innerHTML).replace(/(?:<br>)+$/, '');
};

type RichTextBarProps = {
	// Its classes: is-apart when it stands in its consumer's row.
	className: string;
	// The look of its tools: dark on its own from the tablet up, plain in its consumer's row and on a phone.
	variant: TextToolbarProps['variant'];
	// The tools that put in a token.
	tokenTools: TextToolbarItem[];
	// Whether the link's fields are open.
	isLinkOpen: boolean;
	onLinkOpenChange: (isOpen: boolean) => void;
	// Called after a tool changed the text.
	onChange: () => void;
	// Called when a press on the bar starts.
	onMouseDown: (event: MouseEvent<HTMLDivElement>) => void;
	// Called by "Klaar", which takes the focus off the text and so the bar off the keyboard. Defaults to none: no "Klaar",
	// for a bar in its consumer's row.
	onDone?: () => void;
};

// The bar of the text: bold, italic, a link and its tokens (TextToolbar), and on a phone "Klaar".
const RichTextBar = ({
	className,
	variant,
	tokenTools,
	isLinkOpen,
	onLinkOpenChange,
	onChange,
	onMouseDown,
	onDone,
}: RichTextBarProps) => (
	<div
		className={className}
		onMouseDownCapture={onMouseDown}
	>
		<TextToolbar
			items={tokenTools}
			linkPattern={RICH_TEXT_LINK_PATTERN}
			linkPlaceholder={RICH_TEXT_LINK_PLACEHOLDER}
			isLinkOpen={isLinkOpen}
			onLinkOpenChange={onLinkOpenChange}
			onChange={onChange}
			variant={variant}
		/>
		{onDone && (
			<Button
				variant="text-strong"
				value="Klaar"
				onMouseDown={(event) => event.preventDefault()}
				onClick={onDone}
			/>
		)}
	</div>
);

const RichTextField = ({
	value,
	onValueChange,
	ariaLabel,
	tokens = [],
	placeholder,
	variant = 'field',
	barTarget,
	isReadOnly = false,
	media,
}: RichTextFieldProps) => {
	const isPhone = useMediaQuery(PHONE_QUERY);
	const root = useRef<HTMLDivElement>(null);
	const editable = useRef<HTMLDivElement>(null);
	// The HTML last handed up, which tells a value the page set apart from what was typed here.
	const sentValue = useRef(value);
	// The text is set once; after that the browser holds it while someone types, and it is read back from there.
	const [initialHtml] = useState(() => toFieldHtml(value, tokens));
	const [isLinkOpen, setIsLinkOpen] = useState(false);
	// Whether words of a plain text are selected, which shows its bar.
	const [hasSelection, setHasSelection] = useState(false);

	// Reads the text back and hands it up.
	const sendHtml = () => {
		const element = editable.current;

		if (!element) {
			return;
		}

		const html = readFieldHtml(element);

		sentValue.current = html;
		onValueChange(html);
	};

	// A value the page sets (a text put back) replaces what the field shows; what was typed here is there already.
	useEffect(() => {
		const element = editable.current;

		if (!element || value === sentValue.current) {
			return;
		}

		element.innerHTML = toFieldHtml(value, tokens);
		sentValue.current = value;
	}, [value, tokens]);

	// A phone's keyboard covers the bottom of the page without making the page shorter, so the bar stands on it at the
	// height the visible part of the page lost (--rich-text-field-keyboard-inset, read while the field has focus).
	useEffect(() => {
		const viewport = window.visualViewport;

		if (!viewport) {
			return;
		}

		const handleViewportChange = () => {
			const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);

			root.current?.style.setProperty('--rich-text-field-keyboard-inset', `${inset}px`);
		};

		handleViewportChange();
		viewport.addEventListener('resize', handleViewportChange);
		viewport.addEventListener('scroll', handleViewportChange);

		return () => {
			viewport.removeEventListener('resize', handleViewportChange);
			viewport.removeEventListener('scroll', handleViewportChange);
		};
	}, []);

	// A plain text shows its bar only while words in it are selected, and puts it just above them: the place of the
	// selection, measured from the field, goes in --rich-text-field-selection-start and -top, again when the text scrolls
	// inside its box. The link's fields take the selection into their own inputs, so the bar stays while they are open
	// (isLinkOpen).
	useEffect(() => {
		const text = editable.current;

		if (variant !== 'plain' || barTarget !== undefined || !text) {
			return;
		}

		const handleSelectionChange = () => {
			const element = editable.current;
			const field = root.current;
			const selection = window.getSelection();

			if (!element || !field || !selection || selection.isCollapsed || !element.contains(selection.anchorNode)) {
				setHasSelection(false);
				return;
			}

			const words = selection.getRangeAt(0).getBoundingClientRect();
			const fieldBox = field.getBoundingClientRect();

			field.style.setProperty('--rich-text-field-selection-start', `${words.left - fieldBox.left}px`);
			field.style.setProperty('--rich-text-field-selection-top', `${words.top - fieldBox.top}px`);
			setHasSelection(true);
		};

		document.addEventListener('selectionchange', handleSelectionChange);
		text.addEventListener('scroll', handleSelectionChange);

		return () => {
			document.removeEventListener('selectionchange', handleSelectionChange);
			text.removeEventListener('scroll', handleSelectionChange);
		};
	}, [variant, barTarget]);

	// A tool acts on the selection, so a press on the bar while the text has none puts the cursor at the end of the text
	// first. The link's fields open in a portal, whose presses React still passes through here: those are left alone.
	const handleBarMouseDown = (event: MouseEvent<HTMLDivElement>) => {
		const element = editable.current;
		const selection = window.getSelection();
		const isOnBar = event.currentTarget.contains(event.target as Node);

		if (!element || !selection || !isOnBar || element.contains(selection.anchorNode)) {
			return;
		}

		element.focus();
		selection.selectAllChildren(element);
		selection.collapseToEnd();
	};

	const handleInsertToken = (token: RichTextToken) => {
		document.execCommand('insertHTML', false, createTokenChip(token).outerHTML);
		sendHtml();
	};

	// Enter starts a new line, the same in every browser (some would start a <div>, which the cleaning takes out).
	const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'Enter') {
			return;
		}

		event.preventDefault();
		document.execCommand('insertLineBreak');
	};

	// Pasted text comes in plain, line by line, so no styles from another site come along.
	const handlePaste = (event: ClipboardEvent<HTMLDivElement>) => {
		event.preventDefault();

		const lines = event.clipboardData.getData('text/plain').split(/\r?\n/);

		lines.forEach((line, index) => {
			if (index > 0) {
				document.execCommand('insertLineBreak');
			}

			document.execCommand('insertText', false, line);
		});
	};

	const tokenTools: TextToolbarItem[] = tokens.map((token) => ({
		value: token.value,
		icon: 'plus',
		onClick: () => handleInsertToken(token),
	}));

	return (
		<div
			ref={root}
			className={classNames('rich-text-field', `is-${variant}`, isReadOnly && 'is-read-only')}
		>
			{barTarget && !isReadOnly && createPortal(
				<RichTextBar
					className="rich-text-field-bar is-apart"
					variant="plain"
					tokenTools={tokenTools}
					isLinkOpen={isLinkOpen}
					onLinkOpenChange={setIsLinkOpen}
					onChange={sendHtml}
					onMouseDown={handleBarMouseDown}
				/>,
				barTarget,
			)}
			{barTarget === undefined && !isReadOnly && (variant === 'field' || hasSelection || isLinkOpen) && (
				<RichTextBar
					className="rich-text-field-bar"
					variant={isPhone ? 'plain' : 'dark'}
					tokenTools={tokenTools}
					isLinkOpen={isLinkOpen}
					onLinkOpenChange={setIsLinkOpen}
					onChange={sendHtml}
					onMouseDown={handleBarMouseDown}
					onDone={() => editable.current?.blur()}
				/>
			)}
			<div
				ref={editable}
				className={classNames('rich-text-field-text', value === '' && 'is-empty')}
				contentEditable={!isReadOnly}
				suppressContentEditableWarning
				role="textbox"
				aria-multiline="true"
				aria-readonly={isReadOnly || undefined}
				aria-label={ariaLabel}
				aria-placeholder={placeholder}
				// An editable element has no placeholder of its own: the stylesheet shows this one while the text is empty.
				data-placeholder={placeholder}
				// The text is set once, cleaned (toFieldHtml); after that the browser holds it while someone types.
				dangerouslySetInnerHTML={{ __html: initialHtml }}
				onInput={sendHtml}
				onKeyDown={handleKeyDown}
				onPaste={handlePaste}
			/>
			{media && (
				<div className="rich-text-field-media">
					<Media
						variant={media.variant}
						src={media.src}
						alt={media.alt}
						size={media.size}
						ratio={media.ratio}
						mode={media.mode}
						className={media.className}
					/>
					{media.caption && (
						<p className="body is-caption rich-text-field-media-caption">
							<Icon name="lock" />
							{media.caption}
						</p>
					)}
				</div>
			)}
		</div>
	);
};

export default RichTextField;
