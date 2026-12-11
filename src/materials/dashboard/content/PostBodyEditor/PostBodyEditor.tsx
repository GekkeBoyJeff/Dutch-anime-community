// PostBodyEditor is the text of a post as it will be on the site: headings, paragraphs, lists and quotes, each with its
// mark in the margin. The bar above makes bold, italic, a link, a heading or a list; typing "/" in an empty line offers
// the same.

import DOMPurify from 'isomorphic-dompurify';
import type { KeyboardEvent } from 'react';
import { useRef, useState } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';
import Interactive from '@/materials/basics/Interactive/Interactive';

export type PostBodyEditorProps = {
	// The text as simple HTML (<h2>, <p>, <ul>, <blockquote>, <strong>, <em>, <a>), as it is stored and shown on the site.
	value: string;
	// Called with the new HTML after every change.
	onChange: (html: string) => void;
	// Whether it can be changed. Defaults to true.
	isEditable?: boolean;
};

// A part of the text: a heading, a paragraph, a list or a quote.
type PostParagraphType = 'heading' | 'paragraph' | 'list' | 'quote';

type PostParagraph = {
	id: string;
	type: PostParagraphType;
	// The HTML inside it when it was made. While someone types, the browser holds the text; it is read back from there.
	initialHtml: string;
};

// One kind of paragraph, or a link, that "/" offers: its name, a line about it and the mark it shows.
type PostInsertOption = {
	type: PostParagraphType | 'link';
	label: string;
	sub: string;
	mark: string;
};

// What "/" offers, filtered by what follows the slash ("/tus" finds Tussenkop).
const INSERT_OPTIONS: PostInsertOption[] = [
	{
		type: 'heading',
		label: 'Tussenkop',
		sub: 'Een kop boven een stuk tekst',
		mark: 'H2',
	},
	{
		type: 'list',
		label: 'Lijst',
		sub: 'Punten onder elkaar',
		mark: '•',
	},
	{
		type: 'quote',
		label: 'Citaat',
		sub: 'Wat iemand zei',
		mark: '“',
	},
	{
		type: 'link',
		label: 'Link',
		sub: 'Naar een pagina of site',
		mark: '↗',
	},
];

// The mark in the margin before each kind of paragraph.
const MARKS: Record<PostParagraphType, string> = {
	heading: 'H2',
	paragraph: '¶',
	list: '•',
	quote: '“',
};

// The element each kind of paragraph is.
const PARAGRAPH_ELEMENTS: Record<PostParagraphType, 'h2' | 'p' | 'ul' | 'blockquote'> = {
	heading: 'h2',
	paragraph: 'p',
	list: 'ul',
	quote: 'blockquote',
};

// A new paragraph, with its own id as React's key.
const createParagraph = (type: PostParagraphType, initialHtml = ''): PostParagraph => ({
	id: crypto.randomUUID(),
	type,
	initialHtml,
});

// The tags a post's text may hold, the same as the site lets through (the Content component).
const ALLOWED_TAGS = ['p', 'br', 'strong', 'b', 'em', 'i', 'a', 'ul', 'li', 'h2', 'h3', 'blockquote'];

// Reads stored HTML into paragraphs. A list keeps its <li> items; a quote its text. The HTML is cleaned first: it comes
// from the database, and anyone with edit access to Inhoud could have written something else than this editor does.
const parseParagraphs = (html: string): PostParagraph[] => {
	const clean = DOMPurify.sanitize(html, {
		ALLOWED_TAGS,
		ALLOWED_ATTR: ['href'],
		ALLOWED_URI_REGEXP: /^(?:https?:|\/)/i,
	});
	const body = new DOMParser().parseFromString(clean, 'text/html').body;
	const paragraphs: PostParagraph[] = [];

	for (const element of Array.from(body.children)) {
		const tag = element.tagName.toLowerCase();

		if (tag === 'h2' || tag === 'h3') {
			paragraphs.push(createParagraph('heading', element.innerHTML));
		} else if (tag === 'ul' || tag === 'ol') {
			paragraphs.push(createParagraph('list', element.innerHTML));
		} else if (tag === 'blockquote') {
			paragraphs.push(createParagraph('quote', element.querySelector('p')?.innerHTML ?? element.innerHTML));
		} else {
			paragraphs.push(createParagraph('paragraph', element.innerHTML));
		}
	}

	return paragraphs.length > 0 ? paragraphs : [createParagraph('paragraph')];
};

// The HTML a paragraph is stored as.
const buildParagraphHtml = (type: PostParagraphType, inner: string): string => {
	if (type === 'heading') {
		return `<h2>${inner}</h2>`;
	}

	if (type === 'list') {
		return `<ul>${inner}</ul>`;
	}

	if (type === 'quote') {
		return `<blockquote><p>${inner}</p></blockquote>`;
	}

	return `<p>${inner}</p>`;
};

// The text of a paragraph turned into another kind: a list gets one item, a list back to text loses its items.
const convertParagraphHtml = (element: HTMLElement | undefined, from: PostParagraphType, to: PostParagraphType): string => {
	if (!element) {
		return to === 'list' ? '<li></li>' : '';
	}

	if (from === 'list') {
		const text = Array.from(element.querySelectorAll('li')).map((item) => item.innerHTML).join(' ');

		return to === 'list' ? element.innerHTML : text;
	}

	return to === 'list' ? `<li>${element.innerHTML}</li>` : element.innerHTML;
};

type PostBodyToolbarProps = {
	// The kind of the paragraph the cursor is in, which marks "Tussenkop" or "Lijst". Defaults to none.
	current?: PostParagraphType;
	// Called with the kind the paragraph turns into: back to a paragraph when it already is that kind.
	onChangeType: (type: PostParagraphType) => void;
	// Called with the browser's command for the selected words: bold or italic.
	onFormat: (command: 'bold' | 'italic') => void;
	// Called by "Link".
	onAddLink: () => void;
};

// The bar above the text: "Tussenkop", bold, italic, "Link" and "Lijst". A press keeps the focus and the selection in
// the text, which pressing a tool would otherwise take away.
const PostBodyToolbar = ({
	current,
	onChangeType,
	onFormat,
	onAddLink,
}: PostBodyToolbarProps) => {
	return (
		<div
			className="post-body-editor-bar"
			role="toolbar"
			aria-label="Opmaak"
			data-colorset="dark"
		>
			<Interactive
				value="Tussenkop"
				ariaPressed={current === 'heading'}
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => onChangeType(current === 'heading' ? 'paragraph' : 'heading')}
			/>
			<Interactive
				value="B"
				ariaLabel="Vet"
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => onFormat('bold')}
			/>
			<Interactive
				className="is-italic"
				value="I"
				ariaLabel="Schuin"
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => onFormat('italic')}
			/>
			<Interactive
				value="Link"
				onMouseDown={(event) => event.preventDefault()}
				onClick={onAddLink}
			/>
			<Interactive
				value="Lijst"
				ariaPressed={current === 'list'}
				onMouseDown={(event) => event.preventDefault()}
				onClick={() => onChangeType(current === 'list' ? 'paragraph' : 'list')}
			/>
		</div>
	);
};

type PostBodyInsertMenuProps = {
	// What "/" offers, filtered by what follows the slash.
	items: PostInsertOption[];
	// Called with the kind that is chosen.
	onInsert: (type: PostParagraphType | 'link') => void;
};

// The menu "/" opens under an empty line: each kind with its mark, its name and a line about it.
const PostBodyInsertMenu = ({
	items,
	onInsert,
}: PostBodyInsertMenuProps) => {
	return (
		<div
			className="post-body-editor-insert"
			role="menu"
			aria-label="Invoegen"
			data-colorset="white"
		>
			<p className="body is-caption post-body-editor-insert-label">Invoegen</p>
			{items.map((option) => (
				<Interactive
					key={option.type}
					role="menuitem"
					onMouseDown={(event) => event.preventDefault()}
					onClick={() => onInsert(option.type)}
				>
					<span className="post-body-editor-insert-mark">{option.mark}</span>
					<span className="post-body-editor-insert-text">
						<span className="body is-small">{option.label}</span>
						<span className="body is-caption">{option.sub}</span>
					</span>
				</Interactive>
			))}
		</div>
	);
};

// No pictures in the text: the photos of a post sit above it and, for a thank-you post, under it. Each paragraph is its
// own editable element, so the browser does the typing; the HTML is read back from it. Pasted text comes in plain, so
// no styles from another site sneak in. The site cleans the HTML again when it shows it.
const PostBodyEditor = ({
	value,
	onChange,
	isEditable = true,
}: PostBodyEditorProps) => {
	const [paragraphs, setParagraphs] = useState<PostParagraph[]>(() => parseParagraphs(value));
	const [currentId, setCurrentId] = useState<string>();
	const [slash, setSlash] = useState<{ id: string; query: string }>();
	const elements = useRef(new Map<string, HTMLElement>());

	// Reads every paragraph back from the browser and hands the HTML up. Empty paragraphs are left out.
	const sendHtml = (list: PostParagraph[] = paragraphs) => {
		const html = list
			.map((paragraph) => {
				const inner = elements.current.get(paragraph.id)?.innerHTML ?? paragraph.initialHtml;
				const isEmpty = inner.replace(/<br\s*\/?>|<\/?li>/g, '').trim() === '';

				return isEmpty ? '' : buildParagraphHtml(paragraph.type, inner);
			})
			.join('');

		onChange(html);
	};

	// Waits one frame: a paragraph that was just added is only in the page after React's next render.
	const focusParagraph = (id: string) => {
		requestAnimationFrame(() => elements.current.get(id)?.focus());
	};

	// Turns a paragraph into another kind, keeping its text.
	const changeType = (id: string, type: PostParagraphType) => {
		const next = paragraphs.map((paragraph) => {
			if (paragraph.id !== id) {
				return paragraph;
			}

			const element = elements.current.get(id);
			const converted = createParagraph(type, convertParagraphHtml(element, paragraph.type, type));

			return converted;
		});

		setParagraphs(next);
		setSlash(undefined);
		sendHtml(next);

		const changed = next.find((paragraph, index) => paragraphs[index]?.id === id);

		if (changed) {
			setCurrentId(changed.id);
			focusParagraph(changed.id);
		}
	};

	// document.execCommand is old, but still the one browser call that turns the selected words into a link (or bold or
	// italic) and keeps the browser's own undo working.
	const handleAddLink = () => {
		const url = window.prompt('Link naar (https://… of /agenda)');

		if (url && /^(https?:\/\/|\/)/.test(url)) {
			document.execCommand('createLink', false, url);
			sendHtml();
		}
	};

	const handleInput = (paragraph: PostParagraph) => {
		const text = elements.current.get(paragraph.id)?.textContent ?? '';

		setSlash(text.startsWith('/') && !text.includes(' ')
			? {
				id: paragraph.id,
				query: text.slice(1).toLowerCase(),
			}
			: undefined);
		sendHtml();
	};

	const handleInsert = (type: PostParagraphType | 'link') => {
		if (!slash) {
			return;
		}

		const element = elements.current.get(slash.id);

		if (element) {
			element.innerHTML = '';
		}

		if (type === 'link') {
			setSlash(undefined);
			element?.focus();
			handleAddLink();

			return;
		}

		changeType(slash.id, type);
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLElement>, paragraph: PostParagraph) => {
		const element = elements.current.get(paragraph.id);
		const isEmpty = (element?.textContent ?? '') === '';
		const index = paragraphs.indexOf(paragraph);

		// Enter ends a heading, paragraph or quote and starts a new paragraph; in a list it makes the next item.
		if (event.key === 'Enter' && !event.shiftKey && paragraph.type !== 'list') {
			event.preventDefault();

			const added = createParagraph('paragraph');
			const next = paragraphs.toSpliced(index + 1, 0, added);

			setParagraphs(next);
			setSlash(undefined);
			focusParagraph(added.id);

			return;
		}

		// Backspace in an empty paragraph removes it and goes back to the one before.
		const previous = paragraphs[index - 1];

		if (event.key === 'Backspace' && isEmpty && previous) {
			event.preventDefault();

			const next = paragraphs.toSpliced(index, 1);

			setParagraphs(next);
			sendHtml(next);
			focusParagraph(previous.id);
		}
	};

	const handleAddParagraphAtEnd = () => {
		const added = createParagraph('paragraph');

		setParagraphs([...paragraphs, added]);
		focusParagraph(added.id);
	};

	const current = paragraphs.find((paragraph) => paragraph.id === currentId);
	const insertOptions = INSERT_OPTIONS.filter((option) => option.label.toLowerCase().startsWith(slash?.query ?? ''));

	return (
		<div className="post-body-editor">
			{isEditable && (
				<PostBodyToolbar
					current={current?.type}
					onChangeType={(type) => current && changeType(current.id, type)}
					onFormat={(command) => {
						document.execCommand(command);
						sendHtml();
					}}
					onAddLink={handleAddLink}
				/>
			)}

			<div className="post-body-editor-text">
				{paragraphs.map((paragraph) => {
					// One tag type for TypeScript: the four tags take the same ref and props.
					const Element = PARAGRAPH_ELEMENTS[paragraph.type] as 'h2';

					return (
						<div
							key={paragraph.id}
							className={classNames('post-body-editor-paragraph', `is-${paragraph.type}`)}
						>
							<span
								className="post-body-editor-mark"
								aria-hidden="true"
							>
								{MARKS[paragraph.type]}
							</span>
							<Element
								ref={(element: HTMLElement | null) => {
									if (element) {
										elements.current.set(paragraph.id, element);
									} else {
										elements.current.delete(paragraph.id);
									}
								}}
								className={classNames(paragraph.type === 'heading' ? 'title is-h3' : 'body', 'post-body-editor-editable')}
								contentEditable={isEditable}
								suppressContentEditableWarning
								// The text is set once, cleaned (parseParagraphs); after that the browser holds it while someone types.
								dangerouslySetInnerHTML={{ __html: paragraph.initialHtml }}
								aria-label={paragraph.type === 'heading' ? 'Tussenkop' : 'Tekst'}
								onFocus={() => setCurrentId(paragraph.id)}
								onInput={() => handleInput(paragraph)}
								onKeyDown={(event: KeyboardEvent<HTMLElement>) => handleKeyDown(event, paragraph)}
								onPaste={(event) => {
									event.preventDefault();
									document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
								}}
							/>
							{slash?.id === paragraph.id && insertOptions.length > 0 && (
								<PostBodyInsertMenu
									items={insertOptions}
									onInsert={handleInsert}
								/>
							)}
						</div>
					);
				})}

				{isEditable && (
					<Interactive onClick={handleAddParagraphAtEnd}>
						<Icon name="plus" />
						Typ verder, of / voor een tussenkop, een lijst of een citaat
					</Interactive>
				)}
			</div>
		</div>
	);
};

export default PostBodyEditor;
