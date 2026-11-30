'use client';

// 'use client' makes this component also run in the browser: it keeps the paragraphs in state, and the browser does the
// typing.

import DOMPurify from 'isomorphic-dompurify';
import type { KeyboardEvent } from 'react';
import { useRef, useState } from 'react';

import { classNames } from '@/lib/classNames';
import Icon from '@/materials/basics/Icon/Icon';

// The text of a post as it will be on the site: headings, paragraphs, lists and quotes, each with its mark in the
// margin. The bar above makes bold, italic, a link, a heading or a list; typing "/" in an empty line offers the same.

type PostBodyEditorProps = {
	// The text as simple HTML (<h2>, <p>, <ul>, <blockquote>, <strong>, <em>, <a>), as it is stored and shown on the site.
	value: string;
	// Called with the new HTML after every change.
	onChange: (html: string) => void;
	// Whether it can be changed. Defaults to true.
	isEditable?: boolean;
};

// A part of the text: a heading, a paragraph, a list or a quote.
type ParagraphType = 'heading' | 'paragraph' | 'list' | 'quote';

type PostParagraph = {
	id: string;
	type: ParagraphType;
	// The HTML inside it when it was made. While someone types, the browser holds the text; it is read back from there.
	initialHtml: string;
};

// What "/" offers, filtered by what follows the slash ("/tus" finds Tussenkop).
const INSERT_OPTIONS: { type: ParagraphType | 'link'; label: string; sub: string; mark: string }[] = [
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
const MARKS: Record<ParagraphType, string> = {
	heading: 'H2',
	paragraph: '¶',
	list: '•',
	quote: '“',
};

// A new paragraph, with its own id as React's key.
const createParagraph = (type: ParagraphType, initialHtml = ''): PostParagraph => ({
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
const buildParagraphHtml = (type: ParagraphType, inner: string): string => {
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
const convertParagraphHtml = (element: HTMLElement | undefined, from: ParagraphType, to: ParagraphType): string => {
	if (!element) {
		return to === 'list' ? '<li></li>' : '';
	}

	if (from === 'list') {
		const text = Array.from(element.querySelectorAll('li')).map((item) => item.innerHTML).join(' ');

		return to === 'list' ? element.innerHTML : text;
	}

	return to === 'list' ? `<li>${element.innerHTML}</li>` : element.innerHTML;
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
	const changeType = (id: string, type: ParagraphType) => {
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

	const handleInsert = (type: ParagraphType | 'link') => {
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
		<div className="post-body">
			{isEditable && (
				<div
					className="post-body-bar"
					role="toolbar"
					aria-label="Opmaak"
					data-colorset="dark"
				>
					<button
						type="button"
						className={classNames('post-body-tool', current?.type === 'heading' && 'is-active')}
						// Keeps the focus and the selection in the text: pressing a tool would otherwise take them away.
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => current && changeType(current.id, current.type === 'heading' ? 'paragraph' : 'heading')}
					>
						Tussenkop
					</button>
					<button
						type="button"
						className="post-body-tool is-bold"
						aria-label="Vet"
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => {
							document.execCommand('bold');
							sendHtml();
						}}
					>
						B
					</button>
					<button
						type="button"
						className="post-body-tool is-italic"
						aria-label="Schuin"
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => {
							document.execCommand('italic');
							sendHtml();
						}}
					>
						I
					</button>
					<button
						type="button"
						className="post-body-tool"
						onMouseDown={(event) => event.preventDefault()}
						onClick={handleAddLink}
					>
						Link
					</button>
					<button
						type="button"
						className={classNames('post-body-tool', current?.type === 'list' && 'is-active')}
						onMouseDown={(event) => event.preventDefault()}
						onClick={() => current && changeType(current.id, current.type === 'list' ? 'paragraph' : 'list')}
					>
						Lijst
					</button>
				</div>
			)}

			<div className="post-body-text">
				{paragraphs.map((paragraph) => {
					// One tag type for TypeScript: the four tags take the same ref and props.
					const Element = {
						heading: 'h2',
						paragraph: 'p',
						list: 'ul',
						quote: 'blockquote',
					}[paragraph.type] as 'h2';

					return (
						<div
							key={paragraph.id}
							className={classNames('post-body-paragraph', `is-${paragraph.type}`)}
						>
							<span
								className="post-body-mark"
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
								className={paragraph.type === 'heading' ? 'title is-h3' : 'body'}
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
								<div
									className="post-body-insert"
									role="menu"
									aria-label="Invoegen"
									data-colorset="white"
								>
									<p className="body is-caption post-body-insert-label">Invoegen</p>
									{insertOptions.map((option) => (
										<button
											key={option.type}
											type="button"
											role="menuitem"
											className="post-body-insert-option"
											onMouseDown={(event) => event.preventDefault()}
											onClick={() => handleInsert(option.type)}
										>
											<span className="post-body-insert-mark">{option.mark}</span>
											<span className="post-body-insert-text">
												<span className="body is-small">{option.label}</span>
												<span className="body is-caption">{option.sub}</span>
											</span>
										</button>
									))}
								</div>
							)}
						</div>
					);
				})}

				{isEditable && (
					<button
						type="button"
						className="post-body-more"
						onClick={handleAddParagraphAtEnd}
					>
						<Icon name="plus" />
						Typ verder, of / voor een tussenkop, een lijst of een citaat
					</button>
				)}
			</div>
		</div>
	);
};

export default PostBodyEditor;
